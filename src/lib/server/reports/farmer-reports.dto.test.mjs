import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  DistributionReportQuerySchema,
  DistributionReportSchema,
  FarmerEarningsSummarySchema,
  FarmerPayoutHistorySchema,
} from './farmer-reports.dto'

describe('farmer-reports.dto', () => {
  it('validates DistributionReportQuerySchema filters', () => {
    const valid = DistributionReportQuerySchema.safeParse({
      from: '2026-11-01',
      to: '2026-11-28',
      farmId: '11111111-1111-4111-8111-111111111111',
    })
    assert.equal(valid.success, true)

    const invalid = DistributionReportQuerySchema.safeParse({ from: '01-11-2026' })
    assert.equal(invalid.success, false)
  })

  it('validates DistributionReportSchema, FarmerEarningsSummarySchema, and FarmerPayoutHistorySchema', () => {
    const report = DistributionReportSchema.safeParse({
      totalDistributedKg: 120.5,
      completedOrdersCount: 4,
      activeStockKg: 35,
      unfitStockKg: 2.5,
      byCommodity: [
        {
          commodityName: 'Tomat Merah',
          distributedKg: 120.5,
          completedOrdersCount: 4,
          activeStockKg: 35,
          unfitStockKg: 2.5,
        },
      ],
    })
    assert.equal(report.success, true)

    const earnings = FarmerEarningsSummarySchema.safeParse({
      featureEnabled: false,
      grossSalesIdr: 0,
      refundTotalIdr: 0,
      gatewayFeeIdr: 0,
      netEntitlementIdr: 0,
      disbursedPayoutIdr: 0,
      pendingSettlementIdr: 0,
    })
    assert.equal(earnings.success, true)

    const payouts = FarmerPayoutHistorySchema.safeParse({
      featureEnabled: true,
      items: [
        {
          id: 'p1',
          orderId: 'o1',
          commodityName: 'Tomat Merah',
          grossAmountIdr: 100000,
          netAmountIdr: 100000,
          status: 'paid',
          settledAt: '2026-11-28T08:00:00.000Z',
        },
      ],
    })
    assert.equal(payouts.success, true)
  })
})
