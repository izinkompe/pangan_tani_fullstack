import 'server-only'
import { and, eq, lt, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  notifications,
  offers,
  orders,
  paymentAttempts,
  payments,
  stockMovements,
} from '@/lib/db/schema'
import { cancelOrExpireMidtransTransaction } from '@/lib/server/payments/midtrans-client'

export async function expireOverdueOffersAndOrders(): Promise<{
  expiredOffers: number
  cancelledOrders: number
}> {
  const db = getDb()
  const now = new Date()

  const expiredOfferRows = await db
    .update(offers)
    .set({ status: 'expired', updatedAt: now })
    .where(and(eq(offers.status, 'active'), lt(offers.orderDeadline, now)))
    .returning({ id: offers.id })

  const overdueOrders = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, 'pending_payment'), lt(orders.paymentDeadlineAt, now)))

  let cancelledOrders = 0
  for (const row of overdueOrders) {
    const expiredProviderOrderIds = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(orders)
        .set({ status: 'cancelled', updatedAt: now })
        .where(and(eq(orders.id, row.id), eq(orders.status, 'pending_payment')))
        .returning({
          id: orders.id,
          offerId: orders.offerId,
          buyerId: orders.buyerId,
          quantityKg: orders.quantityKg,
        })

      if (!updated) return null

      const expiredAttempts = await tx
        .update(paymentAttempts)
        .set({ status: 'expired', updatedAt: now })
        .where(and(eq(paymentAttempts.orderId, updated.id), eq(paymentAttempts.status, 'pending')))
        .returning({ providerOrderId: paymentAttempts.providerOrderId })

      await tx
        .update(offers)
        .set({
          availableStockKg: sql`${offers.availableStockKg} + ${updated.quantityKg}::numeric`,
          reservedStockKg: sql`GREATEST(0, ${offers.reservedStockKg} - ${updated.quantityKg}::numeric)`,
          updatedAt: now,
        })
        .where(eq(offers.id, updated.offerId))

      await tx
        .update(payments)
        .set({ status: 'expired', updatedAt: now })
        .where(eq(payments.orderId, updated.id))

      await tx.insert(stockMovements).values({
        offerId: updated.offerId,
        orderId: updated.id,
        type: 'release',
        quantityKg: updated.quantityKg,
        reason: 'Kedaluwarsa otomatis melewati tenggat pembayaran',
      })

      await tx
        .insert(notifications)
        .values({
          userId: updated.buyerId,
          eventKey: `order:expired:${updated.id}`,
          type: 'order_update',
          title: 'Pesanan dibatalkan otomatis',
          message: 'Pesanan melewati batas waktu pembayaran 30 menit dan stok telah dilepas.',
          href: `/pesanan/${updated.id}`,
        })
        .onConflictDoNothing()

      return expiredAttempts.map((attempt) => attempt.providerOrderId)
    })

    if (expiredProviderOrderIds) {
      cancelledOrders += 1
      for (const providerOrderId of expiredProviderOrderIds) {
        await cancelOrExpireMidtransTransaction(providerOrderId)
      }
    }
  }

  return { expiredOffers: expiredOfferRows.length, cancelledOrders }
}
