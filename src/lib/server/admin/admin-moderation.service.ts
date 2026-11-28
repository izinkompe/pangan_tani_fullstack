import 'server-only'

import { desc, eq } from 'drizzle-orm'
import { revalidateTag } from 'next/cache'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { auditLogs, farmerStores, offers, orders, userProfiles } from '@/lib/db/schema'
import { buildKvKey, deleteKvKey } from '@/lib/server/cache/kv-cache'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import type { AdminOfferModerationItem } from '@/types/api/admin'
import type { ModerateAdminOfferBodyDTO } from './admin.dto'

export async function listAdminOffers(): Promise<AdminOfferModerationItem[]> {
  const db = getDb()
  const rows = await db
    .select({
      id: offers.id,
      farmerId: offers.farmerId,
      farmerName: userProfiles.name,
      commodityName: offers.commodityName,
      category: offers.category,
      status: offers.status,
      pricePerKg: offers.pricePerKg,
      availableStockKg: offers.availableStockKg,
      reservedStockKg: offers.reservedStockKg,
      soldStockKg: offers.soldStockKg,
      pickupAddressArea: farmerStores.areaName,
      orderDeadline: offers.orderDeadline,
    })
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .leftJoin(farmerStores, eq(offers.farmerId, farmerStores.farmerId))
    .orderBy(desc(offers.createdAt))

  return rows.map((row) => ({
    id: row.id,
    farmerId: row.farmerId,
    farmerName: row.farmerName,
    commodityName: row.commodityName,
    category: row.category,
    pricePerKg: Number(row.pricePerKg),
    availableStockKg: Number(row.availableStockKg),
    reservedStockKg: Number(row.reservedStockKg),
    soldStockKg: Number(row.soldStockKg),
    pickupAddressArea: row.pickupAddressArea ?? 'Wilayah belum diatur',
    orderDeadline: row.orderDeadline.toISOString(),
    status: row.status,
  }))
}

export async function moderateAdminOffer(
  adminId: string,
  offerId: string,
  body: ModerateAdminOfferBodyDTO
): Promise<AdminOfferModerationItem> {
  const db = getDb()
  const now = new Date()

  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: offers.id,
        farmerId: offers.farmerId,
        commodityName: offers.commodityName,
        status: offers.status,
      })
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Penawaran tidak ditemukan', 'NOT_FOUND')
    }

    const existingOrders = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.offerId, offerId))
      .limit(1)

    const hasOrderHistory = existingOrders.length > 0

    await tx
      .update(offers)
      .set({ status: body.status, updatedAt: now })
      .where(eq(offers.id, offerId))

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: 'admin:moderate_offer',
      targetType: 'offer',
      targetId: offerId,
      beforeState: { status: existing.status },
      afterState: {
        status: body.status,
        reason: body.reason ?? null,
        hasOrderHistory,
      },
    })

    return {
      id: offerId,
      farmerId: existing.farmerId,
      commodityName: existing.commodityName,
    }
  })

  await Promise.all([
    deleteKvKey(buildKvKey('offers', 'detail', offerId)),
    deleteKvKey(buildKvKey('offers', 'expiring-soon')),
    deleteKvKey(buildKvKey('offers', 'list', 'default')),
  ])
  revalidateTag('offers', 'max')

  const notificationMessage =
    body.status === 'closed' && body.reason
      ? `Penawaran ${updated.commodityName} telah ditutup oleh admin dengan alasan: ${body.reason}`
      : `Penawaran ${updated.commodityName} kini berstatus ${body.status}.`

  await emitNotifications([
    {
      userId: updated.farmerId,
      eventKey: `offer:moderated:${offerId}:${body.status}:${now.getTime()}`,
      type: 'system_alert',
      title: 'Status penawaran dimoderasi admin',
      message: notificationMessage,
      href: '/dashboard/penawaran',
    },
  ])

  const allOffers = await listAdminOffers()
  const matched = allOffers.find((item) => item.id === offerId)
  if (!matched) {
    throw new ApiError(404, 'Penawaran tidak ditemukan', 'NOT_FOUND')
  }
  return matched
}
