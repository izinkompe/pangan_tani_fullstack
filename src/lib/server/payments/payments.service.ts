import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, desc, eq, or } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  notifications,
  orders,
  paymentAttempts,
  paymentEvents,
  payments,
  userProfiles,
} from '@/lib/db/schema'
import { env } from '@/lib/env'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { invalidateOrderCaches } from '@/lib/server/orders/orders-cache'
import type { OwnerOrderDTO } from '@/lib/server/orders/orders.dto'
import { getOrderForSession } from '@/lib/server/orders/orders.service'
import { createSignedPrivateReadUrl, isR2Configured } from '@/lib/server/storage/r2'
import { assertOwnedObjectKey } from '@/lib/server/storage/upload-key'
import {
  createMidtransSnapTransaction,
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
  OwnerPaymentDetailDTO,
  PaymentAttemptStatusDTO,
  PaymentSessionDTO,
  PaymentSyncDTO,
  SubmitPaymentProofBodyDTO,
} from './payments.dto'

export async function getPaymentDetailForSession(
  session: ServerSession,
  orderId: string
): Promise<OwnerPaymentDetailDTO> {
  const order = await getOrderForSession(session, orderId)
  const db = getDb()

  const [paymentRows, attemptRows] = await Promise.all([
    db
      .select({
        id: payments.id,
        orderId: payments.orderId,
        status: payments.status,
        amount: payments.amount,
        proofObjectKey: payments.proofObjectKey,
        notes: payments.notes,
        rejectionReason: payments.rejectionReason,
        verifiedAt: payments.verifiedAt,
        updatedAt: payments.updatedAt,
      })
      .from(payments)
      .where(eq(payments.orderId, orderId))
      .limit(1),
    db
      .select({
        id: paymentAttempts.id,
        providerOrderId: paymentAttempts.providerOrderId,
        providerTransactionId: paymentAttempts.providerTransactionId,
        status: paymentAttempts.status,
        providerStatus: paymentAttempts.providerStatus,
        snapToken: paymentAttempts.snapToken,
        snapRedirectUrl: paymentAttempts.snapRedirectUrl,
        method: paymentAttempts.method,
        expiresAt: paymentAttempts.expiresAt,
        paidAt: paymentAttempts.paidAt,
        lastSyncedAt: paymentAttempts.lastSyncedAt,
        isAnomaly: paymentAttempts.isAnomaly,
        anomalyReason: paymentAttempts.anomalyReason,
      })
      .from(paymentAttempts)
      .where(eq(paymentAttempts.orderId, orderId))
      .orderBy(desc(paymentAttempts.createdAt))
      .limit(1),
  ])

  const row = paymentRows[0]
  if (!row) {
    throw new ApiError(404, 'Detail pembayaran tidak ditemukan', 'NOT_FOUND')
  }

  const latestAttempt = attemptRows[0] ?? null
  const isCancelledOrder = order.status === 'cancelled'
  const proofUrl =
    row.proofObjectKey && isR2Configured()
      ? await createSignedPrivateReadUrl(row.proofObjectKey, 120)
      : null

  return {
    id: row.id,
    orderId: row.orderId,
    status: row.status,
    amount: row.amount,
    bankName: order.bankAccount.bankName,
    accountNumber: order.bankAccount.accountNumber,
    accountHolder: order.bankAccount.accountHolderName,
    paymentDeadline: order.paymentDeadline,
    proofUrl,
    notes: row.notes,
    rejectionReason: row.rejectionReason,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
    providerOrderId: latestAttempt?.providerOrderId ?? null,
    providerTransactionId: latestAttempt?.providerTransactionId ?? null,
    snapToken: isCancelledOrder ? null : (latestAttempt?.snapToken ?? null),
    snapRedirectUrl: isCancelledOrder ? null : (latestAttempt?.snapRedirectUrl ?? null),
    attemptStatus: latestAttempt?.status ?? null,
    providerStatus: latestAttempt?.providerStatus ?? null,
    method: latestAttempt?.method ?? null,
    expiresAt: latestAttempt?.expiresAt ? latestAttempt.expiresAt.toISOString() : null,
    paidAt: latestAttempt?.paidAt ? latestAttempt.paidAt.toISOString() : null,
    lastSyncedAt: latestAttempt?.lastSyncedAt ? latestAttempt.lastSyncedAt.toISOString() : null,
    isAnomaly: latestAttempt?.isAnomaly ?? false,
    anomalyReason: latestAttempt?.anomalyReason ?? null,
    isMidtransConfigured: isMidtransConfigured(),
  }
}

export async function createOrReusePaymentSession(
  session: ServerSession,
  orderId: string
): Promise<PaymentSessionDTO> {
  const order = await getOrderForSession(session, orderId)
  if (order.buyerId !== session.userId) {
    throw new ApiError(403, 'Hanya pembeli pemilik pesanan yang dapat membayar', 'FORBIDDEN')
  }
  if (order.status === 'cancelled') {
    throw new ApiError(
      409,
      'Pesanan sudah dibatalkan dan tidak dapat dibayar lagi',
      'ORDER_CANCELLED'
    )
  }
  if (order.status !== 'pending_payment') {
    throw new ApiError(409, 'Pesanan tidak dalam status menunggu pembayaran', 'INVALID_ORDER_STATE')
  }

  const deadlineMs = Date.parse(order.paymentDeadline)
  const now = new Date()
  if (Number.isFinite(deadlineMs) && now.getTime() > deadlineMs) {
    throw new ApiError(409, 'Batas waktu pembayaran telah berakhir', 'PAYMENT_EXPIRED')
  }

  const db = getDb()
  const existingAttempts = await db
    .select()
    .from(paymentAttempts)
    .where(eq(paymentAttempts.orderId, orderId))
    .orderBy(desc(paymentAttempts.createdAt))
    .limit(5)

  const paidAttempt = existingAttempts.find((a) => a.status === 'paid')
  if (paidAttempt) {
    throw new ApiError(409, 'Pesanan ini sudah memiliki pembayaran terverifikasi', 'ALREADY_PAID')
  }

  const anomalyAttempt = existingAttempts.find((a) => a.status === 'anomaly')
  if (anomalyAttempt) {
    throw new ApiError(
      409,
      'Pembayaran sebelumnya sedang ditinjau. Periksa status terlebih dahulu.',
      'PAYMENT_UNDER_REVIEW'
    )
  }

  const reusableAttempt = existingAttempts.find(
    (a) =>
      a.status === 'pending' &&
      Boolean(a.snapToken) &&
      (!a.expiresAt || a.expiresAt.getTime() > now.getTime())
  )

  if (reusableAttempt && reusableAttempt.snapToken) {
    return {
      orderId,
      attemptId: reusableAttempt.id,
      providerOrderId: reusableAttempt.providerOrderId,
      snapToken: reusableAttempt.snapToken,
      snapRedirectUrl: reusableAttempt.snapRedirectUrl,
      amount: reusableAttempt.amount,
      attemptStatus: reusableAttempt.status,
      expiresAt: (reusableAttempt.expiresAt ?? new Date(deadlineMs)).toISOString(),
      isSimulated: reusableAttempt.snapToken.startsWith('sim-snap-'),
      reused: true,
    }
  }

  const [buyerProfile] = await db
    .select({
      name: userProfiles.name,
      email: userProfiles.email,
      phone: userProfiles.phone,
    })
    .from(userProfiles)
    .where(eq(userProfiles.userId, order.buyerId))
    .limit(1)

  const suffix = `${now.getTime().toString(36)}-${randomBytes(3).toString('hex')}`
  const providerOrderId = `PT-${order.id.slice(0, 8)}-${suffix}`.toUpperCase()
  const expiresAt = Number.isFinite(deadlineMs)
    ? new Date(deadlineMs)
    : new Date(now.getTime() + 30 * 60 * 1000)

  const snapResult = await createMidtransSnapTransaction({
    providerOrderId,
    amountIdr: order.totalPrice,
    commodityName: order.commodityName,
    quantityKg: order.quantityKg,
    customerName: order.buyerContactName ?? buyerProfile?.name,
    customerPhone: order.buyerContactPhone ?? buyerProfile?.phone,
    customerEmail: buyerProfile?.email,
    expiresAt,
    callbackUrl: `${env.NEXT_PUBLIC_APP_URL}/pesanan/${order.id}/bayar`,
  })

  const insertedAttempt = await db.transaction(async (tx) => {
    const [freshOrder] = await tx
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, order.id))
      .limit(1)

    if (!freshOrder || freshOrder.status === 'cancelled') {
      throw new ApiError(
        409,
        'Pesanan sudah dibatalkan dan tidak dapat dibayar lagi',
        'ORDER_CANCELLED'
      )
    }
    if (freshOrder.status !== 'pending_payment') {
      throw new ApiError(
        409,
        'Pesanan tidak dalam status menunggu pembayaran',
        'INVALID_ORDER_STATE'
      )
    }

    const [created] = await tx
      .insert(paymentAttempts)
      .values({
        orderId: order.id,
        providerOrderId,
        amount: order.totalPrice,
        status: 'pending',
        providerStatus: 'pending',
        snapToken: snapResult.token,
        snapRedirectUrl: snapResult.redirectUrl,
        expiresAt,
        lastSyncedAt: now,
      })
      .returning()

    await tx
      .insert(paymentEvents)
      .values({
        paymentAttemptId: created.id,
        providerOrderId,
        dedupeKey: `session:${created.id}`,
        eventType: 'payment.session_created',
        status: 'pending',
        sanitizedPayload: {
          amount: order.totalPrice,
          isSimulated: snapResult.isSimulated,
        },
      })
      .onConflictDoNothing()

    return created
  })

  return {
    orderId: order.id,
    attemptId: insertedAttempt.id,
    providerOrderId,
    snapToken: snapResult.token,
    snapRedirectUrl: snapResult.redirectUrl,
    amount: order.totalPrice,
    attemptStatus: insertedAttempt.status,
    expiresAt: expiresAt.toISOString(),
    isSimulated: snapResult.isSimulated,
    reused: false,
  }
}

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

export async function submitPaymentProofForOrder(
  session: ServerSession,
  orderId: string,
  body: SubmitPaymentProofBodyDTO
): Promise<OwnerOrderDTO> {
  const order = await getOrderForSession(session, orderId)
  if (order.buyerId !== session.userId) {
    throw new ApiError(
      403,
      'Hanya pembeli pemilik pesanan yang dapat mengunggah bukti',
      'FORBIDDEN'
    )
  }
  if (order.status === 'cancelled') {
    throw new ApiError(
      409,
      'Pesanan sudah dibatalkan dan tidak dapat dibayar lagi',
      'ORDER_CANCELLED'
    )
  }
  if (order.status !== 'pending_payment') {
    throw new ApiError(409, 'Pesanan tidak dalam status menunggu pembayaran', 'INVALID_ORDER_STATE')
  }
  if (Date.now() > Date.parse(order.paymentDeadline)) {
    throw new ApiError(409, 'Batas waktu pembayaran 30 menit telah berakhir', 'PAYMENT_EXPIRED')
  }

  const proofObjectKey = assertOwnedObjectKey(
    body.proofObjectKey,
    'payment_proof',
    session.userId,
    'bukti pembayaran'
  )

  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    const [updatedOrder] = await tx
      .update(orders)
      .set({ status: 'payment_submitted', updatedAt: now })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.buyerId, session.userId),
          eq(orders.status, 'pending_payment')
        )
      )
      .returning({ id: orders.id })

    if (!updatedOrder) {
      throw new ApiError(409, 'Status pesanan telah berubah', 'INVALID_ORDER_STATE')
    }

    await tx
      .update(payments)
      .set({
        status: 'under_review',
        proofObjectKey,
        notes: body.notes ?? null,
        updatedAt: now,
      })
      .where(eq(payments.orderId, orderId))

    await tx
      .insert(notifications)
      .values({
        userId: order.farmerId,
        eventKey: `payment:submitted:${orderId}`,
        type: 'order_update',
        title: 'Bukti pembayaran diunggah',
        message: 'Pembeli telah mengunggah bukti transfer dan menunggu verifikasi.',
        href: '/dashboard/pesanan',
      })
      .onConflictDoNothing()
  })

  return getOrderForSession(session, orderId)
}
