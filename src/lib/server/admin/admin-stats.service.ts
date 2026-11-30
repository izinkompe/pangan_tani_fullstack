import 'server-only'

import { and, desc, eq, gte, lte, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  auditLogs,
  carbonFactors,
  farmerStores,
  offers,
  orders,
  userProfiles,
} from '@/lib/db/schema'
import type {
  AdminDetailedDistributionStats,
  AdminExportPreview,
  AreaDistributionItem,
  CarbonFactor,
  CategoryDistributionItem,
} from '@/types/api/admin'
import { escapeCsvCell } from './admin-csv'
import type { AdminExportStatsQueryDTO, AdminStatsQueryDTO } from './admin.dto'

export async function getAdminDistributionStats(
  query: AdminStatsQueryDTO = {}
): Promise<AdminDetailedDistributionStats> {
  const db = getDb()
  const conditions = [eq(orders.status, 'completed')]

  if (query.dateFrom) {
    conditions.push(gte(orders.createdAt, new Date(query.dateFrom)))
  }
  if (query.dateTo) {
    conditions.push(lte(orders.createdAt, new Date(query.dateTo)))
  }
  if (query.category) {
    conditions.push(eq(offers.category, query.category))
  }
  if (query.area) {
    conditions.push(eq(farmerStores.areaName, query.area))
  }

  const [orderStats, farmerCount, buyerCount, categoryRows, areaRows] = await Promise.all([
    db
      .select({
        completedOrders: sql<number>`count(*)::int`,
        totalRescuedKg: sql<string>`coalesce(sum(${orders.confirmedWeightKg}), 0)::text`,
        totalCarbonSaved: sql<string>`coalesce(sum(${orders.confirmedWeightKg} * coalesce(${carbonFactors.co2eKgPerKg}, 0)), 0)::text`,
        eligibleWeight: sql<string>`coalesce(sum(case when ${carbonFactors.co2eKgPerKg} is not null then ${orders.confirmedWeightKg} else 0 end), 0)::text`,
        ineligibleWeight: sql<string>`coalesce(sum(case when ${carbonFactors.co2eKgPerKg} is null then ${orders.confirmedWeightKg} else 0 end), 0)::text`,
      })
      .from(orders)
      .leftJoin(offers, eq(orders.offerId, offers.id))
      .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
      .leftJoin(carbonFactors, eq(offers.category, carbonFactors.category))
      .where(and(...conditions)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(userProfiles)
      .where(eq(userProfiles.role, 'farmer')),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(userProfiles)
      .where(eq(userProfiles.role, 'buyer')),
    db
      .select({
        category: sql<string>`coalesce(${offers.category}, 'Lainnya')`,
        totalWeight: sql<string>`coalesce(sum(${orders.confirmedWeightKg}), 0)::text`,
        carbonSaved: sql<string>`coalesce(sum(${orders.confirmedWeightKg} * coalesce(${carbonFactors.co2eKgPerKg}, 0)), 0)::text`,
        transactionCount: sql<number>`count(*)::int`,
      })
      .from(orders)
      .leftJoin(offers, eq(orders.offerId, offers.id))
      .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
      .leftJoin(carbonFactors, eq(offers.category, carbonFactors.category))
      .where(and(...conditions))
      .groupBy(sql`coalesce(${offers.category}, 'Lainnya')`),
    db
      .select({
        areaName: sql<string>`coalesce(${farmerStores.areaName}, 'Wilayah Tidak Tercatat')`,
        totalWeight: sql<string>`coalesce(sum(${orders.confirmedWeightKg}), 0)::text`,
        transactionCount: sql<number>`count(*)::int`,
      })
      .from(orders)
      .leftJoin(offers, eq(orders.offerId, offers.id))
      .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
      .where(and(...conditions))
      .groupBy(sql`coalesce(${farmerStores.areaName}, 'Wilayah Tidak Tercatat')`)
      .orderBy(desc(sql`sum(${orders.confirmedWeightKg})`))
      .limit(10),
  ])

  const totalKg = Number(orderStats[0]?.totalRescuedKg ?? 0)
  const eligibleKg = Number(orderStats[0]?.eligibleWeight ?? 0)
  const ineligibleKg = Number(orderStats[0]?.ineligibleWeight ?? 0)
  const coveragePercent = totalKg > 0 ? Number(((eligibleKg / totalKg) * 100).toFixed(1)) : 100

  const byCategory: CategoryDistributionItem[] = categoryRows.map((r) => ({
    category: r.category,
    totalWeightKg: Number(r.totalWeight),
    carbonSavedKgCo2e: Number(r.carbonSaved),
    transactionCount: r.transactionCount,
  }))

  const byArea: AreaDistributionItem[] = areaRows.map((r) => ({
    areaName: r.areaName,
    totalWeightKg: Number(r.totalWeight),
    transactionCount: r.transactionCount,
  }))

  return {
    totalDistributedWeightKg: totalKg,
    totalRescuedFoodKg: totalKg,
    totalCarbonSavedKgCo2e: Number(orderStats[0]?.totalCarbonSaved ?? 0),
    totalCompletedTransactions: orderStats[0]?.completedOrders ?? 0,
    activeFarmersCount: farmerCount[0]?.count ?? 0,
    activeBuyersCount: buyerCount[0]?.count ?? 0,
    carbonCoverage: {
      eligibleWeightKg: eligibleKg,
      ineligibleWeightKg: ineligibleKg,
      coveragePercent,
      methodologyVersion: 'KLHK / IPCC 2024 (v1.2)',
    },
    byCategory,
    byArea,
  }
}

export async function listCarbonFactors(): Promise<CarbonFactor[]> {
  const db = getDb()
  const rows = await db
    .select({
      id: carbonFactors.id,
      category: carbonFactors.category,
      label: carbonFactors.label,
      co2eKgPerKg: carbonFactors.co2eKgPerKg,
      source: carbonFactors.source,
      updatedAt: carbonFactors.updatedAt,
    })
    .from(carbonFactors)

  return rows.map((row) => ({
    id: row.id,
    category: row.category,
    commodityName: row.label,
    factorKgCo2ePerKg: Number(row.co2eKgPerKg),
    source: row.source,
    version: '1.0',
    updatedAt: row.updatedAt.toISOString(),
  }))
}

export async function exportAdminStats(
  adminId: string,
  query: AdminExportStatsQueryDTO
): Promise<AdminExportPreview | { filename: string; csv: string }> {
  const db = getDb()
  const conditions = [eq(orders.status, 'completed')]

  if (query.dateFrom) {
    conditions.push(gte(orders.createdAt, new Date(query.dateFrom)))
  }
  if (query.dateTo) {
    conditions.push(lte(orders.createdAt, new Date(query.dateTo)))
  }
  if (query.category) {
    conditions.push(eq(offers.category, query.category))
  }
  if (query.area) {
    conditions.push(eq(farmerStores.areaName, query.area))
  }

  const columns = [
    'Tanggal Selesai',
    'Komoditas',
    'Kategori',
    'Bobot (kg)',
    'Total Transaksi (Rp)',
    'Karbon Tercegah (kg CO2e)',
    'Wilayah Distribusi',
  ]

  const mapOrderRow = (r: {
    commodityName: string
    category: string | null
    weightKg: string | null
    totalPrice: number
    co2Factor: string | null
    areaName: string | null
    completedDate: Date | null
    createdAt: Date
  }) => {
    const dateStr = (r.completedDate ?? r.createdAt).toISOString().split('T')[0]
    const weight = Number(r.weightKg ?? 0)
    const factor = Number(r.co2Factor ?? 0)
    const carbon = Number((weight * factor).toFixed(2))

    return [
      dateStr ?? '-',
      r.commodityName,
      r.category ?? 'Lainnya',
      weight.toString(),
      r.totalPrice.toString(),
      carbon.toString(),
      r.areaName ?? 'Wilayah Tidak Tercatat',
    ]
  }

  if (query.format === 'preview') {
    const [countRows, sampleOrderRows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(orders)
        .leftJoin(offers, eq(orders.offerId, offers.id))
        .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
        .where(and(...conditions)),
      db
        .select({
          commodityName: orders.commodityNameSnapshot,
          category: offers.category,
          weightKg: orders.confirmedWeightKg,
          totalPrice: orders.totalPrice,
          co2Factor: carbonFactors.co2eKgPerKg,
          areaName: farmerStores.areaName,
          completedDate: orders.receiptConfirmedAt,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .leftJoin(offers, eq(orders.offerId, offers.id))
        .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
        .leftJoin(carbonFactors, eq(offers.category, carbonFactors.category))
        .where(and(...conditions))
        .orderBy(desc(orders.createdAt))
        .limit(5),
    ])

    return {
      rowCount: countRows[0]?.count ?? 0,
      columnCount: columns.length,
      columns,
      sampleRows: sampleOrderRows.map(mapOrderRow),
    }
  }

  const rows = await db
    .select({
      id: orders.id,
      commodityName: orders.commodityNameSnapshot,
      category: offers.category,
      weightKg: orders.confirmedWeightKg,
      totalPrice: orders.totalPrice,
      co2Factor: carbonFactors.co2eKgPerKg,
      areaName: farmerStores.areaName,
      completedDate: orders.receiptConfirmedAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .leftJoin(offers, eq(orders.offerId, offers.id))
    .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
    .leftJoin(carbonFactors, eq(offers.category, carbonFactors.category))
    .where(and(...conditions))
    .orderBy(desc(orders.createdAt))
    .limit(10_000)

  const mappedRows = rows.map(mapOrderRow)

  await db.insert(auditLogs).values({
    actorId: adminId,
    action: 'admin:export_stats',
    targetType: 'distribution_stats',
    targetId: `export-${Date.now()}`,
    afterState: {
      rowCount: mappedRows.length,
      filters: query,
    },
  })

  const csvHeader = columns.map(escapeCsvCell).join(',')
  const csvLines = mappedRows.map((row) => row.map(escapeCsvCell).join(','))
  const csvContent = [csvHeader, ...csvLines].join('\n')

  return {
    filename: `distribusi-pangan-tersalurkan-${Date.now()}.csv`,
    csv: csvContent,
  }
}
