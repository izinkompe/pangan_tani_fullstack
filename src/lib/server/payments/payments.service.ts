import 'server-only'
import { and, eq } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { notifications, orders, payments } from '@/lib/db/schema'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { getOrderForSession } from '@/lib/server/orders/orders.service'
import type { OwnerOrderDTO } from '@/lib/server/orders/orders.dto'
import { createSignedPrivateReadUrl, isR2Configured } from '@/lib/server/storage/r2'
import type { OwnerPaymentDetailDTO, SubmitPaymentProofBodyDTO } from './payments.dto'

export async function getPaymentDetailForSession(
  session: ServerSession,
  orderId: string
): Promise<OwnerPaymentDetailDTO> {
  await getOrderForSession(session, orderId)
  const db = getDb()
  const rows = await db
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
    .limit(1)

  const row = rows[0]
  if (!row) {
    throw new ApiError(404, 'Detail pembayaran tidak ditemukan', 'NOT_FOUND')
  }

  const proofUrl =
    row.proofObjectKey && isR2Configured()
      ? await createSignedPrivateReadUrl(row.proofObjectKey, 120)
      : null

  return {
    id: row.id,
    orderId: row.orderId,
    status: row.status,
    amount: row.amount,
    proofUrl,
    notes: row.notes,
    rejectionReason: row.rejectionReason,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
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
  if (order.status !== 'pending_payment') {
    throw new ApiError(409, 'Pesanan tidak dalam status menunggu pembayaran', 'INVALID_ORDER_STATE')
  }
  if (Date.now() > Date.parse(order.paymentDeadlineAt)) {
    throw new ApiError(409, 'Batas waktu pembayaran 30 menit telah berakhir', 'PAYMENT_EXPIRED')
  }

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
        proofObjectKey: body.proofObjectKey,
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
