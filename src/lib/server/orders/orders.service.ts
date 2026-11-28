import 'server-only'
import { and, eq, gt, sql } from 'drizzle-orm'
import { revalidateTag } from 'next/cache'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  farmerBankAccounts,
  idempotencyKeys,
  notifications,
  offers,
  offerScheduleSlots,
  orders,
  payments,
  stockMovements,
} from '@/lib/db/schema'
import { buildKvKey, deleteKvKey } from '@/lib/server/cache/kv-cache'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import type {
  ConfirmReceiptBodyDTO,
  CreateOrderBodyDTO,
  FarmerProposeScheduleBodyDTO,
  FarmerRestockDecisionBodyDTO,
  OrderListQueryDTO,
  OwnerOrderDTO,
  RespondScheduleProposalBodyDTO,
} from './orders.dto'
import { findOrderById, findOrdersByActor } from './orders.repository'

async function invalidateOrderCaches(offerId: string, userIds: string[]): Promise<void> {
  const tasks: Promise<unknown>[] = [
    deleteKvKey(buildKvKey('offers', 'detail', offerId)),
    deleteKvKey(buildKvKey('offers', 'expiring-soon')),
    deleteKvKey(buildKvKey('offers', 'list', 'default')),
  ]
  for (const userId of userIds) {
    tasks.push(deleteKvKey(buildKvKey('notif', 'unread', userId)))
  }
  await Promise.all(tasks)
  revalidateTag('offers', 'max')
}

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
          message: `Selesaikan transfer untuk ${offer.commodityName} sebelum tenggat 30 menit.`,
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

export async function markOrderReadyForPickup(
  session: ServerSession,
  orderId: string
): Promise<OwnerOrderDTO> {
  const db = getDb()
  const [updated] = await db
    .update(orders)
    .set({ status: 'ready_for_pickup', updatedAt: new Date() })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.farmerId, session.userId),
        eq(orders.status, 'payment_verified')
      )
    )
    .returning({ id: orders.id, offerId: orders.offerId, buyerId: orders.buyerId })

  if (!updated) {
    throw new ApiError(409, 'Pesanan belum siap ditandai siap diambil', 'INVALID_ORDER_STATE')
  }

  await db
    .insert(notifications)
    .values({
      userId: updated.buyerId,
      eventKey: `order:ready:${updated.id}`,
      type: 'order_update',
      title: 'Pesanan siap diambil',
      message: 'Petani telah menyiapkan pesanan Anda untuk diambil sesuai jadwal.',
      href: `/pesanan/${updated.id}`,
    })
    .onConflictDoNothing()

  await invalidateOrderCaches(updated.offerId, [updated.buyerId])
  return getOrderForSession(session, orderId)
}

export async function proposeOrderSchedule(
  session: ServerSession,
  orderId: string,
  body: FarmerProposeScheduleBodyDTO
): Promise<OwnerOrderDTO> {
  const db = getDb()
  const proposedSlot = {
    id: body.slotId ?? crypto.randomUUID(),
    date: body.date,
    startTime: body.startTime,
    endTime: body.endTime,
  }

  const [updated] = await db
    .update(orders)
    .set({
      proposedScheduleSlot: proposedSlot,
      scheduleProposalStatus: 'pending',
      updatedAt: new Date(),
    })
    .where(and(eq(orders.id, orderId), eq(orders.farmerId, session.userId)))
    .returning({ id: orders.id, offerId: orders.offerId, buyerId: orders.buyerId })

  if (!updated) {
    throw new ApiError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND')
  }

  await db
    .insert(notifications)
    .values({
      userId: updated.buyerId,
      eventKey: `order:schedule-proposed:${updated.id}:${proposedSlot.id}`,
      type: 'schedule_proposal',
      title: 'Usulan perubahan jadwal pengambilan',
      message: `Petani mengusulkan jadwal baru pada ${body.date} (${body.startTime}–${body.endTime}).`,
      href: `/pesanan/${updated.id}`,
    })
    .onConflictDoNothing()

  await invalidateOrderCaches(updated.offerId, [updated.buyerId])
  return getOrderForSession(session, orderId)
}

export async function respondToScheduleProposal(
  session: ServerSession,
  orderId: string,
  body: RespondScheduleProposalBodyDTO
): Promise<OwnerOrderDTO> {
  const existing = await getOrderForSession(session, orderId)
  if (existing.buyerId !== session.userId) {
    throw new ApiError(403, 'Hanya pembeli pemilik pesanan yang dapat merespons', 'FORBIDDEN')
  }
  if (existing.scheduleProposalStatus !== 'pending' || !existing.proposedScheduleSlot) {
    throw new ApiError(409, 'Tidak ada usulan jadwal yang menunggu respons', 'INVALID_ORDER_STATE')
  }

  const db = getDb()
  const isAccepted = body.action === 'accept'
  await db
    .update(orders)
    .set({
      scheduleSlotSnapshot: isAccepted ? existing.proposedScheduleSlot : existing.scheduleSlot,
      proposedScheduleSlot: null,
      scheduleProposalStatus: isAccepted ? 'accepted' : 'rejected',
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.buyerId, session.userId),
        eq(orders.scheduleProposalStatus, 'pending')
      )
    )

  await invalidateOrderCaches(existing.offerId, [existing.farmerId])
  return getOrderForSession(session, orderId)
}

export async function confirmBuyerReceipt(
  session: ServerSession,
  orderId: string,
  body: ConfirmReceiptBodyDTO
): Promise<OwnerOrderDTO> {
  const existing = await getOrderForSession(session, orderId)
  if (existing.buyerId !== session.userId) {
    throw new ApiError(403, 'Hanya pembeli pemilik pesanan yang dapat mengonfirmasi', 'FORBIDDEN')
  }
  if (existing.status !== 'ready_for_pickup') {
    throw new ApiError(409, 'Pesanan belum berstatus siap diambil', 'INVALID_ORDER_STATE')
  }

  const confirmedText = body.confirmedWeightKg.toFixed(3)
  const orderedText = existing.quantityKg.toFixed(3)
  const isShortfall = body.confirmedWeightKg + 0.0005 < existing.quantityKg
  const nextStatus = isShortfall ? 'disputed' : 'completed'

  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(orders)
      .set({
        status: nextStatus,
        confirmedWeightKg: confirmedText,
        weightDiscrepancyNote: body.note ?? null,
        updatedAt: now,
      })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.buyerId, session.userId),
          eq(orders.status, 'ready_for_pickup')
        )
      )
      .returning({ id: orders.id })

    if (!updated) {
      throw new ApiError(409, 'Status pesanan telah berubah', 'INVALID_ORDER_STATE')
    }

    await tx
      .update(offers)
      .set({
        reservedStockKg: sql`GREATEST(0, ${offers.reservedStockKg} - ${orderedText}::numeric)`,
        soldStockKg: sql`${offers.soldStockKg} + ${confirmedText}::numeric`,
        updatedAt: now,
      })
      .where(eq(offers.id, existing.offerId))

    await tx.insert(stockMovements).values({
      offerId: existing.offerId,
      orderId,
      actorId: session.userId,
      type: 'sold',
      quantityKg: confirmedText,
      reason: isShortfall ? 'Konfirmasi terima dengan selisih berat' : 'Konfirmasi terima selesai',
    })
  })

  await invalidateOrderCaches(existing.offerId, [existing.buyerId, existing.farmerId])
  return getOrderForSession(session, orderId)
}

export async function applyFarmerRestockDecision(
  session: ServerSession,
  orderId: string,
  body: FarmerRestockDecisionBodyDTO
): Promise<OwnerOrderDTO> {
  const existing = await getOrderForSession(session, orderId)
  if (existing.farmerId !== session.userId) {
    throw new ApiError(
      403,
      'Hanya petani pemilik pesanan yang dapat melakukan restock',
      'FORBIDDEN'
    )
  }

  const db = getDb()
  const now = new Date()
  if (body.restockKg > 0) {
    const restockText = body.restockKg.toFixed(3)
    await db.transaction(async (tx) => {
      await tx
        .update(offers)
        .set({
          availableStockKg: sql`${offers.availableStockKg} + ${restockText}::numeric`,
          updatedAt: now,
        })
        .where(eq(offers.id, existing.offerId))

      await tx.insert(stockMovements).values({
        offerId: existing.offerId,
        orderId,
        actorId: session.userId,
        type: 'restock',
        quantityKg: restockText,
        reason: body.reason ?? 'Keputusan restock petani',
      })
    })
  }

  await invalidateOrderCaches(existing.offerId, [existing.farmerId])
  return getOrderForSession(session, orderId)
}
