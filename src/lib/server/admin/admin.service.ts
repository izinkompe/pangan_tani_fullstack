import 'server-only'
import { desc, eq, sql } from 'drizzle-orm'
import { revalidateTag } from 'next/cache'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  auditLogs,
  carbonFactors,
  farmerStores,
  farmerVerifications,
  offers,
  orders,
  userProfiles,
} from '@/lib/db/schema'
import { buildKvKey, deleteKvKey, getOrSetKvCache } from '@/lib/server/cache/kv-cache'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import type { ModerateAdminOfferBodyDTO, VerifyAdminFarmerBodyDTO } from './admin.dto'

export async function getAdminDistributionStats() {
  const key = buildKvKey('admin', 'stats', 'distribution')
  return getOrSetKvCache(key, 60, async () => {
    const db = getDb()
    const [orderStats, farmerCount, offerCount] = await Promise.all([
      db
        .select({
          totalOrders: sql<number>`count(*)::int`,
          completedOrders: sql<number>`count(*) filter (where ${orders.status} = 'completed')::int`,
          totalRescuedKg: sql<string>`coalesce(sum(${orders.confirmedWeightKg}) filter (where ${orders.status} = 'completed'), 0)::text`,
        })
        .from(orders),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(userProfiles)
        .where(eq(userProfiles.role, 'farmer')),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(offers)
        .where(eq(offers.status, 'active')),
    ])

    return {
      totalOrders: orderStats[0]?.totalOrders ?? 0,
      completedOrders: orderStats[0]?.completedOrders ?? 0,
      totalRescuedKg: Number(orderStats[0]?.totalRescuedKg ?? 0),
      totalFarmers: farmerCount[0]?.count ?? 0,
      activeOffers: offerCount[0]?.count ?? 0,
    }
  })
}

export async function listCarbonFactors() {
  const db = getDb()
  const rows = await db
    .select({
      id: carbonFactors.id,
      category: carbonFactors.category,
      label: carbonFactors.label,
      co2eKgPerKg: carbonFactors.co2eKgPerKg,
      source: carbonFactors.source,
    })
    .from(carbonFactors)

  return rows.map((row) => ({ ...row, co2eKgPerKg: Number(row.co2eKgPerKg) }))
}

export async function listAdminFarmers() {
  const db = getDb()
  return db
    .select({
      id: userProfiles.userId,
      name: userProfiles.name,
      email: userProfiles.email,
      organization: userProfiles.organization,
      isVerifiedFarmer: userProfiles.isVerifiedFarmer,
      storeName: farmerStores.storeName,
      areaName: farmerStores.areaName,
      createdAt: userProfiles.createdAt,
    })
    .from(userProfiles)
    .leftJoin(farmerStores, eq(userProfiles.userId, farmerStores.farmerId))
    .where(eq(userProfiles.role, 'farmer'))
    .orderBy(desc(userProfiles.createdAt))
}

export async function verifyAdminFarmer(
  adminId: string,
  farmerId: string,
  body: VerifyAdminFarmerBodyDTO
) {
  const db = getDb()
  const now = new Date()

  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        userId: userProfiles.userId,
        isVerifiedFarmer: userProfiles.isVerifiedFarmer,
      })
      .from(userProfiles)
      .where(eq(userProfiles.userId, farmerId))
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Petani tidak ditemukan', 'NOT_FOUND')
    }

    await tx
      .update(userProfiles)
      .set({ isVerifiedFarmer: body.isVerifiedFarmer, updatedAt: now })
      .where(eq(userProfiles.userId, farmerId))

    await tx
      .update(farmerVerifications)
      .set({
        status: body.isVerifiedFarmer ? 'approved' : 'rejected',
        reviewerId: adminId,
        reviewNotes: body.reviewNotes ?? null,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(eq(farmerVerifications.farmerId, farmerId))

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: body.isVerifiedFarmer ? 'admin:verify_farmer' : 'admin:unverify_farmer',
      targetType: 'farmer',
      targetId: farmerId,
      beforeState: { isVerifiedFarmer: existing.isVerifiedFarmer },
      afterState: { isVerifiedFarmer: body.isVerifiedFarmer },
    })

    return { farmerId, isVerifiedFarmer: body.isVerifiedFarmer }
  })

  await emitNotifications([
    {
      userId: farmerId,
      eventKey: `farmer:verify:${farmerId}:${body.isVerifiedFarmer}:${now.getTime()}`,
      type: 'farmer_verification_update',
      title: body.isVerifiedFarmer ? 'Akun petani terverifikasi' : 'Status verifikasi diperbarui',
      message: body.isVerifiedFarmer
        ? 'Selamat! Akun petani Anda telah diverifikasi dan dapat menerbitkan penawaran.'
        : 'Status verifikasi petani Anda memerlukan peninjauan ulang.',
      href: '/dashboard/verifikasi',
    },
  ])

  await deleteKvKey(buildKvKey('farmers', 'store', farmerId))
  return updated
}

export async function listAdminOffers() {
  const db = getDb()
  return db
    .select({
      id: offers.id,
      farmerId: offers.farmerId,
      farmerName: userProfiles.name,
      commodityName: offers.commodityName,
      category: offers.category,
      status: offers.status,
      pricePerKg: offers.pricePerKg,
      availableStockKg: offers.availableStockKg,
      orderDeadline: offers.orderDeadline,
    })
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .orderBy(desc(offers.createdAt))
}

export async function moderateAdminOffer(
  adminId: string,
  offerId: string,
  body: ModerateAdminOfferBodyDTO
) {
  const db = getDb()
  const now = new Date()

  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: offers.id, farmerId: offers.farmerId, status: offers.status })
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Penawaran tidak ditemukan', 'NOT_FOUND')
    }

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
      afterState: { status: body.status },
    })

    return { id: offerId, farmerId: existing.farmerId, status: body.status }
  })

  await Promise.all([
    deleteKvKey(buildKvKey('offers', 'detail', offerId)),
    deleteKvKey(buildKvKey('offers', 'expiring-soon')),
    deleteKvKey(buildKvKey('offers', 'list', 'default')),
  ])
  revalidateTag('offers', 'max')

  await emitNotifications([
    {
      userId: updated.farmerId,
      eventKey: `offer:moderated:${offerId}:${body.status}:${now.getTime()}`,
      type: 'system_alert',
      title: 'Status penawaran diperbarui admin',
      message: `Penawaran Anda kini berstatus ${body.status}.`,
      href: '/dashboard/penawaran',
    },
  ])

  return updated
}

export async function listAdminUsers() {
  const db = getDb()
  return db
    .select({
      id: userProfiles.userId,
      name: userProfiles.name,
      email: userProfiles.email,
      role: userProfiles.role,
      organization: userProfiles.organization,
      isVerifiedFarmer: userProfiles.isVerifiedFarmer,
      createdAt: userProfiles.createdAt,
    })
    .from(userProfiles)
    .orderBy(desc(userProfiles.createdAt))
}
