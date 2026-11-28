import 'server-only'
import { and, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm'

import { getDb } from '@/lib/db'
import { offers, orders, payments, userProfiles } from '@/lib/db/schema'
import { env } from '@/lib/env'
import { buildKvKey, getOrSetKvCache } from '@/lib/server/cache/kv-cache'
import type {
  DistributionCommodityRow,
  DistributionReport,
  DistributionReportQueryDTO,
  FarmerEarningsSummary,
  FarmerPayoutHistory,
} from './farmer-reports.dto'

export async function getFarmerDistributionReport(
  farmerId: string,
  query: DistributionReportQueryDTO
): Promise<DistributionReport> {
  const cacheKey = buildKvKey(
    'reports',
    'distribution',
    farmerId,
    query.from ?? 'all',
    query.to ?? 'all',
    query.farmId ?? 'all'
  )

  return getOrSetKvCache<DistributionReport>(cacheKey, 60, async () => {
    const db = getDb()

    const orderConditions = [eq(orders.farmerId, farmerId), eq(orders.status, 'completed')]
    if (query.from) {
      orderConditions.push(gte(orders.receiptConfirmedAt, new Date(`${query.from}T00:00:00.000Z`)))
    }
    if (query.to) {
      orderConditions.push(lte(orders.receiptConfirmedAt, new Date(`${query.to}T23:59:59.999Z`)))
    }
    if (query.farmId) {
      orderConditions.push(eq(offers.farmId, query.farmId))
    }

    const offerConditions = [eq(offers.farmerId, farmerId)]
    if (query.farmId) {
      offerConditions.push(eq(offers.farmId, query.farmId))
    }

    const [orderRows, offerRows] = await Promise.all([
      db
        .select({
          commodityName: orders.commodityNameSnapshot,
          distributedKg: sql<string>`coalesce(sum(${orders.confirmedWeightKg}), 0)`,
          completedOrdersCount: sql<number>`count(*)::int`,
        })
        .from(orders)
        .leftJoin(offers, eq(orders.offerId, offers.id))
        .where(and(...orderConditions))
        .groupBy(orders.commodityNameSnapshot),
      db
        .select({
          commodityName: offers.commodityName,
          status: offers.status,
          activeStockKg: sql<string>`coalesce(sum(case when ${offers.status} = 'active' then ${offers.availableStockKg} else 0 end), 0)`,
          unfitStockKg: sql<string>`coalesce(sum(${offers.unfitStockKg}), 0)`,
        })
        .from(offers)
        .where(and(...offerConditions))
        .groupBy(offers.commodityName, offers.status),
    ])

    const byCommodityMap = new Map<string, DistributionCommodityRow>()

    for (const row of orderRows) {
      const distributedKg = Number(row.distributedKg)
      byCommodityMap.set(row.commodityName, {
        commodityName: row.commodityName,
        distributedKg,
        completedOrdersCount: row.completedOrdersCount,
        activeStockKg: 0,
        unfitStockKg: 0,
      })
    }

    for (const row of offerRows) {
      const existing = byCommodityMap.get(row.commodityName) ?? {
        commodityName: row.commodityName,
        distributedKg: 0,
        completedOrdersCount: 0,
        activeStockKg: 0,
        unfitStockKg: 0,
      }
      existing.activeStockKg += Number(row.activeStockKg)
      existing.unfitStockKg += Number(row.unfitStockKg)
      byCommodityMap.set(row.commodityName, existing)
    }

    const byCommodity = Array.from(byCommodityMap.values()).sort(
      (a, b) => b.distributedKg - a.distributedKg
    )

    return {
      totalDistributedKg: byCommodity.reduce((sum, item) => sum + item.distributedKg, 0),
      completedOrdersCount: byCommodity.reduce((sum, item) => sum + item.completedOrdersCount, 0),
      activeStockKg: byCommodity.reduce((sum, item) => sum + item.activeStockKg, 0),
      unfitStockKg: byCommodity.reduce((sum, item) => sum + item.unfitStockKg, 0),
      byCommodity,
    }
  })
}

export async function getFarmerEarningsSummary(
  farmerId: string,
  query: DistributionReportQueryDTO
): Promise<FarmerEarningsSummary> {
  if (!env.NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI) {
    return {
      featureEnabled: false,
      grossSalesIdr: 0,
      refundTotalIdr: 0,
      gatewayFeeIdr: 0,
      netEntitlementIdr: 0,
      disbursedPayoutIdr: 0,
      pendingSettlementIdr: 0,
    }
  }

  const db = getDb()
  const conditions = [eq(orders.farmerId, farmerId), eq(payments.status, 'verified')]
  if (query.from) {
    conditions.push(gte(orders.createdAt, new Date(`${query.from}T00:00:00.000Z`)))
  }
  if (query.to) {
    conditions.push(lte(orders.createdAt, new Date(`${query.to}T23:59:59.999Z`)))
  }

  const rows = await db
    .select({
      orderStatus: orders.status,
      totalPrice: orders.totalPrice,
    })
    .from(orders)
    .innerJoin(payments, eq(payments.orderId, orders.id))
    .where(and(...conditions))

  let grossSalesIdr = 0
  let refundTotalIdr = 0
  for (const row of rows) {
    if (row.orderStatus === 'cancelled') {
      refundTotalIdr += row.totalPrice
    } else if (
      row.orderStatus === 'processing' ||
      row.orderStatus === 'ready_for_pickup' ||
      row.orderStatus === 'completed'
    ) {
      grossSalesIdr += row.totalPrice
    }
  }

  const gatewayFeeIdr = 0
  const netEntitlementIdr = Math.max(0, grossSalesIdr - refundTotalIdr - gatewayFeeIdr)
  const disbursedPayoutIdr = 0
  const pendingSettlementIdr = Math.max(0, netEntitlementIdr - disbursedPayoutIdr)

  return {
    featureEnabled: true,
    grossSalesIdr,
    refundTotalIdr,
    gatewayFeeIdr,
    netEntitlementIdr,
    disbursedPayoutIdr,
    pendingSettlementIdr,
  }
}

export async function getFarmerPayoutHistory(farmerId: string): Promise<FarmerPayoutHistory> {
  if (!env.NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI) {
    return { featureEnabled: false, items: [] }
  }

  const db = getDb()
  const rows = await db
    .select({
      paymentId: payments.id,
      orderId: orders.id,
      commodityName: orders.commodityNameSnapshot,
      buyerName: userProfiles.name,
      totalPrice: orders.totalPrice,
      orderStatus: orders.status,
      verifiedAt: payments.verifiedAt,
      createdAt: payments.createdAt,
    })
    .from(orders)
    .innerJoin(payments, eq(payments.orderId, orders.id))
    .leftJoin(userProfiles, eq(orders.buyerId, userProfiles.userId))
    .where(
      and(
        eq(orders.farmerId, farmerId),
        eq(payments.status, 'verified'),
        inArray(orders.status, ['processing', 'ready_for_pickup', 'completed'])
      )
    )
    .orderBy(desc(payments.createdAt))
    .limit(50)

  return {
    featureEnabled: true,
    items: rows.map((row) => ({
      id: row.paymentId,
      orderId: row.orderId,
      commodityName: row.commodityName,
      buyerName: row.buyerName ?? undefined,
      grossAmountIdr: row.totalPrice,
      netAmountIdr: row.totalPrice,
      status: row.orderStatus === 'completed' ? 'completed' : 'paid',
      settledAt: (row.verifiedAt ?? row.createdAt).toISOString(),
    })),
  }
}
