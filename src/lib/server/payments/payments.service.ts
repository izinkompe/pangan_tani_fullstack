import 'server-only'
import { randomBytes } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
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
import { logger } from '@/lib/logger'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import type { OwnerOrderDTO } from '@/lib/server/orders/orders.dto'
import { getOrderForSession } from '@/lib/server/orders/orders.service'
import { createSignedPrivateReadUrl, isR2Configured } from '@/lib/server/storage/r2'
import { assertOwnedObjectKey } from '@/lib/server/storage/upload-key'
import { createMidtransSnapTransaction, isMidtransConfigured } from './midtrans-client'
import type {
  OwnerPaymentDetailDTO,
  PaymentSessionDTO,
  SubmitPaymentProofBodyDTO,
} from './payments.dto'

export { handleMidtransWebhook, syncOrderPaymentStatus } from './payments-sync.service'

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

  logger.info(
    {
      event: 'payment_session_created',
      orderId: order.id,
      attemptId: insertedAttempt.id,
      providerOrderId,
      amount: order.totalPrice,
      isSimulated: snapResult.isSimulated,
    },
    'Sesi pembayaran Snap dibuat'
  )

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
