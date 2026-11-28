import 'server-only'
import { and, eq, gt, sql } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  farmerBankAccounts,
  idempotencyKeys,
  notifications,
  offers,
  offerScheduleSlots,
  orders,
  paymentAttempts,
  payments,
  stockMovements,
} from '@/lib/db/schema'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { cancelOrExpireMidtransTransaction } from '@/lib/server/payments/midtrans-client'
import { invalidateOrderCaches } from './orders-cache'
import type { CreateOrderBodyDTO, OrderListQueryDTO, OwnerOrderDTO } from './orders.dto'
import { findOrderById, findOrdersByActor } from './orders.repository'

export async function listOrdersForSession(
  session: ServerSession,
  query: OrderListQueryDTO
): Promise<OwnerOrderDTO[]> {
  if (session.role !== 'buyer' && session.role !== 'farmer') {
    throw new ApiError(403, 'Akses daftar pesanan ditolak', 'FORBIDDEN')
  }
  return findOrdersByActor(session.userId, session.role, query)
}

export async function getOrderForSession(
  session: ServerSession,
  orderId: string
): Promise<OwnerOrderDTO> {
  const order = await findOrderById(orderId)
  if (!order) {
    throw new ApiError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND')
  }
  const isOwner = order.buyerId === session.userId || order.farmerId === session.userId
  if (!isOwner && session.role !== 'admin') {
    throw new ApiError(403, 'Anda tidak memiliki akses ke pesanan ini', 'FORBIDDEN')
  }
  return order
}

export async function createAtomicOrder(
  session: ServerSession,
  body: CreateOrderBodyDTO,
  idempotencyKey?: string | null
): Promise<OwnerOrderDTO> {
  const db = getDb()
  const now = new Date()
  const qtyText = body.quantityKg.toFixed(3)

  if (idempotencyKey) {
    const existing = await db
      .select({ responseSnapshot: idempotencyKeys.responseSnapshot })
      .from(idempotencyKeys)
      .where(
        and(eq(idempotencyKeys.buyerId, session.userId), eq(idempotencyKeys.key, idempotencyKey))
      )
      .limit(1)
    if (existing[0]) {
      return existing[0].responseSnapshot as OwnerOrderDTO
    }
  }

  const createdOrderId = await db.transaction(async (tx) => {
    const [offer] = await tx
      .select({
        id: offers.id,
        farmerId: offers.farmerId,
        commodityName: offers.commodityName,
        pricePerKg: offers.pricePerKg,
        pickupFullAddress: offers.pickupFullAddress,
      })
      .from(offers)
      .where(
        and(eq(offers.id, body.offerId), eq(offers.status, 'active'), gt(offers.orderDeadline, now))
      )
      .limit(1)

    if (!offer) {
      throw new ApiError(404, 'Penawaran tidak tersedia atau sudah melewati tenggat', 'NOT_FOUND')
    }

    if (body.acceptedPricePerKg !== undefined && body.acceptedPricePerKg !== offer.pricePerKg) {
      throw new ApiError(409, 'Harga penawaran telah berubah', 'PRICE_CHANGED')
    }

    const [slot] = await tx
      .select({
        id: offerScheduleSlots.id,
        date: offerScheduleSlots.date,
        startTime: offerScheduleSlots.startTime,
        endTime: offerScheduleSlots.endTime,
      })
      .from(offerScheduleSlots)
      .where(
        and(
          eq(offerScheduleSlots.id, body.scheduleSlotId),
          eq(offerScheduleSlots.offerId, offer.id),
          eq(offerScheduleSlots.isAvailable, true)
        )
      )
      .limit(1)

    if (!slot) {
      throw new ApiError(
        400,
        'Slot jadwal pengambilan tidak valid atau tidak tersedia',
        'INVALID_SLOT'
      )
    }

    const [bank] = await tx
      .select({
        bankName: farmerBankAccounts.bankName,
        accountNumber: farmerBankAccounts.accountNumber,
        accountHolderName: farmerBankAccounts.accountHolderName,
      })
      .from(farmerBankAccounts)
      .where(eq(farmerBankAccounts.farmerId, offer.farmerId))
      .limit(1)

    if (!bank) {
      throw new ApiError(
        422,
        'Rekening penerima petani belum tersedia. Checkout tidak dapat dilanjutkan.',
        'FARMER_BANK_UNAVAILABLE'
      )
    }

    const reserved = await tx
      .update(offers)
      .set({
        availableStockKg: sql`${offers.availableStockKg} - ${qtyText}::numeric`,
        reservedStockKg: sql`${offers.reservedStockKg} + ${qtyText}::numeric`,
        updatedAt: now,
      })
      .where(
        and(
          eq(offers.id, offer.id),
          eq(offers.status, 'active'),
          gt(offers.orderDeadline, now),
          sql`${offers.availableStockKg} >= ${qtyText}::numeric`
        )
      )
      .returning({ id: offers.id })

    if (reserved.length === 0) {
      throw new ApiError(409, 'Stok penawaran tidak mencukupi', 'INSUFFICIENT_STOCK')
    }

    const totalPrice = Math.round(offer.pricePerKg * body.quantityKg)
    const paymentDeadlineAt = new Date(now.getTime() + 30 * 60 * 1000)

    const [insertedOrder] = await tx
      .insert(orders)
      .values({
        offerId: offer.id,
        buyerId: session.userId,
        farmerId: offer.farmerId,
        status: 'pending_payment',
        commodityNameSnapshot: offer.commodityName,
        pricePerKgSnapshot: offer.pricePerKg,
        quantityKg: qtyText,
        totalPrice,
        scheduleSlotSnapshot: slot,
        bankAccountSnapshot: bank,
        pickupAddressSnapshot: offer.pickupFullAddress,
        buyerAddressSnapshot: body.buyerAddress ?? null,
        contactName: body.contactName ?? null,
        contactPhone: body.contactPhone ?? null,
        notes: body.notes ?? null,
        paymentDeadlineAt,
      })
      .returning({ id: orders.id })

    await tx.insert(payments).values({
      orderId: insertedOrder.id,
      status: 'pending',
      amount: totalPrice,
    })

    await tx.insert(stockMovements).values({
      offerId: offer.id,
      orderId: insertedOrder.id,
      actorId: session.userId,
      type: 'reserve',
      quantityKg: qtyText,
      reason: 'Reservasi stok checkout pesanan',
    })

    await tx
      .insert(notifications)
      .values([
        {
          userId: session.userId,
          eventKey: `order:created:buyer:${insertedOrder.id}`,
          type: 'payment_reminder',
          title: 'Pesanan dibuat, segera selesaikan pembayaran',
          message: `Selesaikan pembayaran untuk ${offer.commodityName} sebelum tenggat 30 menit.`,
          href: `/pesanan/${insertedOrder.id}/bayar`,
        },
        {
          userId: offer.farmerId,
          eventKey: `order:created:farmer:${insertedOrder.id}`,
          type: 'order_update',
          title: 'Pesanan baru masuk',
          message: `Ada reservasi baru ${body.quantityKg} kg untuk ${offer.commodityName}.`,
          href: '/dashboard/pesanan',
        },
      ])
      .onConflictDoNothing()

    return insertedOrder.id
  })

  const created = await findOrderById(createdOrderId)
  if (!created) {
    throw new ApiError(500, 'Gagal memuat pesanan yang dibuat', 'INTERNAL_SERVER_ERROR')
  }

  if (idempotencyKey) {
    await db
      .insert(idempotencyKeys)
      .values({
        buyerId: session.userId,
        key: idempotencyKey,
        orderId: created.id,
        responseSnapshot: created,
      })
      .onConflictDoNothing()
  }

  await invalidateOrderCaches(created.offerId, [created.buyerId, created.farmerId])
  return created
}

export async function cancelBuyerOrder(
  session: ServerSession,
  orderId: string
): Promise<OwnerOrderDTO> {
  const db = getDb()
  const now = new Date()

  const activeAttempts = await db
    .select({ id: paymentAttempts.id, providerOrderId: paymentAttempts.providerOrderId })
    .from(paymentAttempts)
    .where(and(eq(paymentAttempts.orderId, orderId), eq(paymentAttempts.status, 'pending')))

  for (const attempt of activeAttempts) {
    await cancelOrExpireMidtransTransaction(attempt.providerOrderId)
  }

  const cancelled = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(orders)
      .set({ status: 'cancelled', updatedAt: now })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.buyerId, session.userId),
          eq(orders.status, 'pending_payment')
        )
      )
      .returning({
        id: orders.id,
        offerId: orders.offerId,
        farmerId: orders.farmerId,
        quantityKg: orders.quantityKg,
      })

    if (!updated) {
      throw new ApiError(
        409,
        'Pesanan tidak dapat dibatalkan pada status saat ini',
        'INVALID_ORDER_STATE'
      )
    }

    await tx
      .update(paymentAttempts)
      .set({ status: 'expired', updatedAt: now })
      .where(and(eq(paymentAttempts.orderId, orderId), eq(paymentAttempts.status, 'pending')))

    await tx
      .update(payments)
      .set({ status: 'expired', updatedAt: now })
      .where(and(eq(payments.orderId, orderId), eq(payments.status, 'pending')))

    await tx
      .update(offers)
      .set({
        availableStockKg: sql`${offers.availableStockKg} + ${updated.quantityKg}::numeric`,
        reservedStockKg: sql`GREATEST(0, ${offers.reservedStockKg} - ${updated.quantityKg}::numeric)`,
        updatedAt: now,
      })
      .where(eq(offers.id, updated.offerId))

    await tx.insert(stockMovements).values({
      offerId: updated.offerId,
      orderId: updated.id,
      actorId: session.userId,
      type: 'release',
      quantityKg: updated.quantityKg,
      reason: 'Pembatalan pesanan oleh pembeli',
    })

    return updated
  })

  await invalidateOrderCaches(cancelled.offerId, [session.userId, cancelled.farmerId])
  return getOrderForSession(session, orderId)
}
