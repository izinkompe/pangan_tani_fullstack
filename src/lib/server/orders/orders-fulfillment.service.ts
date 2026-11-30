import 'server-only'
import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { notifications, offers, orders, stockMovements } from '@/lib/db/schema'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { invalidateOrderCaches } from './orders-cache'
import type {
  ConfirmReceiptBodyDTO,
  FarmerRestockDecisionBodyDTO,
  OwnerOrderDTO,
} from './orders.dto'
import { getOrderForSession } from './orders.service'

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
        eq(orders.status, 'processing')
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
  const excessKg = body.confirmedWeightKg - existing.quantityKg
  const hasExcess = excessKg > 0.0005
  const nextStatus = isShortfall ? 'disputed' : 'completed'

  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(orders)
      .set({
        status: nextStatus,
        confirmedWeightKg: confirmedText,
        receiptConfirmedAt: now,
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

    if (hasExcess) {
      await tx.insert(stockMovements).values({
        offerId: existing.offerId,
        orderId,
        actorId: session.userId,
        type: 'adjustment',
        quantityKg: (-excessKg).toFixed(3),
        reason: 'Audit kelebihan berat serah terima tanpa biaya tambahan',
      })
    }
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
  const qtyText = existing.quantityKg.toFixed(3)

  await db.transaction(async (tx) => {
    const [updatedOrder] = await tx
      .update(orders)
      .set({
        restockDecision: body.decision,
        restockDecidedAt: now,
        restockNote: body.note ?? null,
        updatedAt: now,
      })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.farmerId, session.userId),
          eq(orders.status, 'cancelled'),
          isNull(orders.restockDecision)
        )
      )
      .returning({ id: orders.id })

    if (!updatedOrder) {
      throw new ApiError(
        409,
        'Keputusan stok hanya dapat dilakukan satu kali pada pesanan yang dibatalkan',
        'INVALID_ORDER_STATE'
      )
    }

    if (body.decision === 'restocked') {
      const [restockedOffer] = await tx
        .update(offers)
        .set({
          availableStockKg: sql`${offers.availableStockKg} + ${qtyText}::numeric`,
          updatedAt: now,
        })
        .where(
          and(
            eq(offers.id, existing.offerId),
            eq(offers.status, 'active'),
            gt(offers.orderDeadline, now)
          )
        )
        .returning({ id: offers.id })

      if (!restockedOffer) {
        throw new ApiError(
          409,
          'Stok hanya dapat dikembalikan ke penawaran yang masih aktif dan belum kedaluwarsa',
          'OFFER_NOT_ACTIVE'
        )
      }
    }

    await tx.insert(stockMovements).values({
      offerId: existing.offerId,
      orderId,
      actorId: session.userId,
      type: body.decision === 'restocked' ? 'restock' : 'discarded',
      quantityKg: qtyText,
      reason:
        body.note ??
        (body.decision === 'restocked'
          ? 'Restock pesanan dibatalkan setelah pemeriksaan kelayakan'
          : 'Stok pesanan dibatalkan dicatat tidak layak jual'),
    })
  })

  await invalidateOrderCaches(existing.offerId, [existing.farmerId])
  return getOrderForSession(session, orderId)
}
