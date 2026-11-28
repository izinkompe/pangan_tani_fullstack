import { z } from 'zod'

export const DistributionReportQuerySchema = z.object({
  from: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  to: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  farmId: z.uuid().optional(),
})
export type DistributionReportQueryDTO = z.output<typeof DistributionReportQuerySchema>

export const DistributionCommodityRowSchema = z.object({
  commodityName: z.string(),
  distributedKg: z.number().nonnegative(),
  completedOrdersCount: z.int().nonnegative(),
  activeStockKg: z.number().nonnegative(),
  unfitStockKg: z.number().nonnegative(),
})
export type DistributionCommodityRow = z.infer<typeof DistributionCommodityRowSchema>

export const DistributionReportSchema = z.object({
  totalDistributedKg: z.number().nonnegative(),
  completedOrdersCount: z.int().nonnegative(),
  activeStockKg: z.number().nonnegative(),
  unfitStockKg: z.number().nonnegative(),
  byCommodity: z.array(DistributionCommodityRowSchema),
})
export type DistributionReport = z.infer<typeof DistributionReportSchema>

export const FarmerEarningsSummarySchema = z.object({
  featureEnabled: z.boolean(),
  grossSalesIdr: z.int().nonnegative(),
  refundTotalIdr: z.int().nonnegative(),
  gatewayFeeIdr: z.int().nonnegative(),
  netEntitlementIdr: z.int().nonnegative(),
  disbursedPayoutIdr: z.int().nonnegative(),
  pendingSettlementIdr: z.int().nonnegative(),
})
export type FarmerEarningsSummary = z.infer<typeof FarmerEarningsSummarySchema>

export const FarmerPayoutStatusSchema = z.enum(['paid', 'completed', 'payout_paid'])

export const FarmerPayoutItemSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  commodityName: z.string(),
  buyerName: z.string().optional(),
  grossAmountIdr: z.int().nonnegative(),
  netAmountIdr: z.int().nonnegative(),
  status: FarmerPayoutStatusSchema,
  settledAt: z.string(),
})
export type FarmerPayoutItem = z.infer<typeof FarmerPayoutItemSchema>

export const FarmerPayoutHistorySchema = z.object({
  featureEnabled: z.boolean(),
  items: z.array(FarmerPayoutItemSchema),
})
export type FarmerPayoutHistory = z.infer<typeof FarmerPayoutHistorySchema>
