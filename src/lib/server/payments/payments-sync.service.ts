import 'server-only'
import { and, desc, eq, or } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { notifications, orders, paymentAttempts, paymentEvents, payments } from '@/lib/db/schema'
import { logger } from '@/lib/logger'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { invalidateOrderCaches } from '@/lib/server/orders/orders-cache'
import { getOrderForSession } from '@/lib/server/orders/orders.service'
import {
  fetchMidtransOrderStatus,
  isMidtransConfigured,
  verifyMidtransSignature,
  type MidtransStatusResponse,
} from './midtrans-client'
import {
  isMidtransAmountValid,
  mapMidtransStatusToAttemptStatus,
  parseMidtransGrossAmountIdr,
} from './midtrans-helpers'
import type {
  MidtransWebhookPayloadDTO,
  PaymentAttemptStatusDTO,
  PaymentSyncDTO,
} from './payments.dto'

async function applyProviderStatusToAttempt(params: {
  attempt: typeof paymentAttempts.$inferSelect
  providerResult: MidtransStatusResponse
  eventType: string
  dedupeKey: string
}): Promise<{
  orderStatus: string
  attemptStatus: PaymentAttemptStatusDTO
  isAnomaly: boolean
  anomalyReason: string | null
  paidAt: Date | null
  method: string | null
}> {
  const { attempt, providerResult, eventType, dedupeKey } = params
  const db = getDb()
  const now = new Date()

  const mappedStatus = mapMidtransStatusToAttemptStatus(
    providerResult.transactionStatus,
    providerResult.fraudStatus
  )
  const providerGrossAmount = parseMidtransGrossAmountIdr(providerResult.grossAmount)
  const amountMatched = isMidtransAmountValid(mappedStatus, providerGrossAmount, attempt.amount)

  let isAnomaly = !amountMatched || mappedStatus === 'anomaly'
  let anomalyReason: string | null = !amountMatched
    ? `Selisih nominal: terdata Rp ${attempt.amount}, provider Rp ${providerGrossAmount}`
    : mappedStatus === 'anomaly'
      ? `Status memerlukan peninjauan: ${providerResult.transactionStatus}`
      : null

  const outcome = await db.transaction(async (tx) => {
    const [orderRow] = await tx
      .select({
        id: orders.id,
        offerId: orders.offerId,
        buyerId: orders.buyerId,
        farmerId: orders.farmerId,
        status: orders.status,
        commodityName: orders.commodityNameSnapshot,
      })
      .from(orders)
      .where(eq(orders.id, attempt.orderId))
      .limit(1)

    if (!orderRow) {
      throw new ApiError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND')
    }

    if (mappedStatus === 'paid' && orderRow.status === 'cancelled') {
      isAnomaly = true
      anomalyReason = 'Pembayaran terlambat setelah pesanan dibatalkan dan stok dilepas'
    }

    const finalAttemptStatus: PaymentAttemptStatusDTO = isAnomaly ? 'anomaly' : mappedStatus
    const nextPaidAt =
      finalAttemptStatus === 'paid' ? (attempt.paidAt ?? now) : (attempt.paidAt ?? null)
    const nextMethod = providerResult.paymentType ?? attempt.method ?? null

    await tx
      .update(paymentAttempts)
      .set({
        status: finalAttemptStatus,
        providerStatus: providerResult.transactionStatus,
        providerTransactionId: providerResult.transactionId ?? attempt.providerTransactionId,
        method: nextMethod,
        paidAt: nextPaidAt,
        isAnomaly,
        anomalyReason,
        rawStatusResponse: providerResult as unknown as Record<string, unknown>,
        lastSyncedAt: now,
        updatedAt: now,
      })
      .where(eq(paymentAttempts.id, attempt.id))

    let nextOrderStatus = orderRow.status

    if (finalAttemptStatus === 'paid' && !isAnomaly) {
      const [updatedOrder] = await tx
        .update(orders)
        .set({ status: 'processing', updatedAt: now })
        .where(
          and(
            eq(orders.id, orderRow.id),
            or(eq(orders.status, 'pending_payment'), eq(orders.status, 'payment_submitted'))
          )
        )
        .returning({ status: orders.status })

      if (updatedOrder) {
        nextOrderStatus = updatedOrder.status
      }

      await tx
        .update(payments)
        .set({
          status: 'verified',
          verifiedAt: nextPaidAt ?? now,
          updatedAt: now,
        })
        .where(eq(payments.orderId, orderRow.id))

      await tx
        .insert(notifications)
        .values([
          {
            userId: orderRow.farmerId,
            eventKey: `payment:verified:farmer:${orderRow.id}`,
            type: 'payment_verified',
            title: 'Pembayaran diterima, pesanan siap disiapkan',
            message: `Pembayaran untuk ${orderRow.commodityName} telah terkonfirmasi via Midtrans.`,
            href: '/dashboard/pesanan',
          },
          {
            userId: orderRow.buyerId,
            eventKey: `payment:verified:buyer:${orderRow.id}`,
            type: 'payment_verified',
            title: 'Pembayaran berhasil dikonfirmasi',
            message: `Pesanan ${orderRow.commodityName} sedang diproses oleh petani.`,
            href: `/pesanan/${orderRow.id}`,
          },
        ])
        .onConflictDoNothing()
    } else if (finalAttemptStatus === 'expired') {
      await tx
        .update(payments)
        .set({ status: 'expired', updatedAt: now })
        .where(and(eq(payments.orderId, orderRow.id), eq(payments.status, 'pending')))
    }

    await tx
      .insert(paymentEvents)
      .values({
        paymentAttemptId: attempt.id,
        providerOrderId: attempt.providerOrderId,
        dedupeKey,
        eventType,
        status: finalAttemptStatus,
        isAnomaly,
        sanitizedPayload: {
          transactionStatus: providerResult.transactionStatus,
          fraudStatus: providerResult.fraudStatus,
          statusCode: providerResult.statusCode,
          paymentType: providerResult.paymentType,
        },
      })
      .onConflictDoNothing()

    return {
      orderRow,
      orderStatus: nextOrderStatus,
      attemptStatus: finalAttemptStatus,
      isAnomaly,
      anomalyReason,
      paidAt: nextPaidAt,
      method: nextMethod,
    }
  })

  await invalidateOrderCaches(outcome.orderRow.offerId, [
    outcome.orderRow.buyerId,
    outcome.orderRow.farmerId,
  ])

  logger.info(
    {
      event: 'payment_status_applied',
      eventType,
      orderId: outcome.orderRow.id,
      providerOrderId: attempt.providerOrderId,
      orderStatus: outcome.orderStatus,
      attemptStatus: outcome.attemptStatus,
      isAnomaly: outcome.isAnomaly,
    },
    'Status pembayaran diperbarui'
  )

  return {
    orderStatus: outcome.orderStatus,
    attemptStatus: outcome.attemptStatus,
    isAnomaly: outcome.isAnomaly,
    anomalyReason: outcome.anomalyReason,
    paidAt: outcome.paidAt,
    method: outcome.method,
  }
}

export async function syncOrderPaymentStatus(
  session: ServerSession,
  orderId: string
): Promise<PaymentSyncDTO> {
  const order = await getOrderForSession(session, orderId)
  const db = getDb()
  const now = new Date()

  const [attempt] = await db
    .select()
    .from(paymentAttempts)
    .where(eq(paymentAttempts.orderId, orderId))
    .orderBy(desc(paymentAttempts.createdAt))
    .limit(1)

  if (
    !attempt ||
    (order.status === 'cancelled' && attempt.status !== 'paid' && attempt.status !== 'anomaly')
  ) {
    return {
      orderId,
      orderStatus: order.status,
      attemptStatus: attempt?.status ?? null,
      providerOrderId: attempt?.providerOrderId ?? null,
      providerStatus: attempt?.providerStatus ?? null,
      method: attempt?.method ?? null,
      paidAt: attempt?.paidAt ? attempt.paidAt.toISOString() : null,
      isAnomaly: attempt?.isAnomaly ?? false,
      anomalyReason: attempt?.anomalyReason ?? null,
      syncedAt: now.toISOString(),
    }
  }

  const providerResult = await fetchMidtransOrderStatus(attempt.providerOrderId)
  if (!providerResult) {
    await db
      .update(paymentAttempts)
      .set({ lastSyncedAt: now, updatedAt: now })
      .where(eq(paymentAttempts.id, attempt.id))

    return {
      orderId,
      orderStatus: order.status,
      attemptStatus: attempt.status,
      providerOrderId: attempt.providerOrderId,
      providerStatus: attempt.providerStatus,
      method: attempt.method,
      paidAt: attempt.paidAt ? attempt.paidAt.toISOString() : null,
      isAnomaly: attempt.isAnomaly,
      anomalyReason: attempt.anomalyReason,
      syncedAt: now.toISOString(),
    }
  }

  const dedupeKey = `sync:${attempt.id}:${providerResult.transactionStatus}:${providerResult.statusCode}:${now.getTime()}`
  const result = await applyProviderStatusToAttempt({
    attempt,
    providerResult,
    eventType: 'payment.sync',
    dedupeKey,
  })

  return {
    orderId,
    orderStatus: result.orderStatus,
    attemptStatus: result.attemptStatus,
    providerOrderId: attempt.providerOrderId,
    providerStatus: providerResult.transactionStatus,
    method: result.method,
    paidAt: result.paidAt ? result.paidAt.toISOString() : null,
    isAnomaly: result.isAnomaly,
    anomalyReason: result.anomalyReason,
    syncedAt: now.toISOString(),
  }
}

export async function handleMidtransWebhook(
  payload: MidtransWebhookPayloadDTO
): Promise<{ received: boolean; providerOrderId: string; status: string }> {
  const validSignature = verifyMidtransSignature({
    orderId: payload.order_id,
    statusCode: payload.status_code,
    grossAmount: payload.gross_amount,
    signatureKey: payload.signature_key,
  })

  if (!validSignature) {
    logger.warn(
      {
        event: 'payment_webhook_invalid_signature',
        providerOrderId: payload.order_id,
        statusCode: payload.status_code,
      },
      'Signature webhook Midtrans tidak valid'
    )
    throw new ApiError(401, 'Signature webhook Midtrans tidak valid', 'INVALID_SIGNATURE')
  }

  const db = getDb()
  const [attempt] = await db
    .select()
    .from(paymentAttempts)
    .where(eq(paymentAttempts.providerOrderId, payload.order_id))
    .limit(1)

  if (!attempt) {
    throw new ApiError(404, 'Transaksi pembayaran tidak ditemukan', 'NOT_FOUND')
  }

  const officialStatus = isMidtransConfigured()
    ? await fetchMidtransOrderStatus(payload.order_id)
    : null

  const authoritativeResult: MidtransStatusResponse = officialStatus ?? {
    statusCode: payload.status_code,
    statusMessage: payload.status_message ?? 'Midtrans webhook notification',
    transactionId: payload.transaction_id,
    orderId: payload.order_id,
    grossAmount: payload.gross_amount,
    currency: 'IDR',
    paymentType: payload.payment_type,
    transactionTime: payload.transaction_time,
    transactionStatus: payload.transaction_status,
    fraudStatus: payload.fraud_status,
    signatureKey: payload.signature_key,
  }

  const dedupeKey = `webhook:${payload.order_id}:${authoritativeResult.transactionStatus}:${authoritativeResult.statusCode}:${authoritativeResult.transactionId ?? 'none'}`
  const outcome = await applyProviderStatusToAttempt({
    attempt,
    providerResult: authoritativeResult,
    eventType: 'payment.webhook',
    dedupeKey,
  })

  return {
    received: true,
    providerOrderId: payload.order_id,
    status: outcome.attemptStatus,
  }
}
