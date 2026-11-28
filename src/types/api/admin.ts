import { z } from 'zod'
import { CommodityCategorySchema, FarmerTypeSchema, UserRoleSchema } from './auth'
import { ComplaintStatusSchema, ComplaintTypeSchema } from './complaints'
export type { ComplaintStatus, ComplaintType } from './complaints'
import { OfferStatusSchema } from './offers'
import { OrderStatusSchema } from './orders'

export const FarmerVerificationStatusSchema = z.enum([
  'pending',
  'under_review',
  'revision_needed',
  'approved',
  'rejected',
])
export type FarmerVerificationStatus = z.infer<typeof FarmerVerificationStatusSchema>

export const DistributionStatsSchema = z.object({
  totalDistributedWeightKg: z.number().nonnegative(),
  totalRescuedFoodKg: z.number().nonnegative(),
  totalCarbonSavedKgCo2e: z.number().nonnegative(),
  totalCompletedTransactions: z.number().nonnegative(),
  activeFarmersCount: z.number().nonnegative(),
  activeBuyersCount: z.number().nonnegative(),
})
export type DistributionStats = z.infer<typeof DistributionStatsSchema>

export const CarbonCoverageSchema = z.object({
  eligibleWeightKg: z.number().nonnegative(),
  ineligibleWeightKg: z.number().nonnegative(),
  coveragePercent: z.number().min(0).max(100),
  methodologyVersion: z.string(),
})
export type CarbonCoverage = z.infer<typeof CarbonCoverageSchema>

export const CategoryDistributionItemSchema = z.object({
  category: z.string(),
  totalWeightKg: z.number().nonnegative(),
  carbonSavedKgCo2e: z.number().nonnegative(),
  transactionCount: z.number().int().nonnegative(),
})
export type CategoryDistributionItem = z.infer<typeof CategoryDistributionItemSchema>

export const AreaDistributionItemSchema = z.object({
  areaName: z.string(),
  totalWeightKg: z.number().nonnegative(),
  transactionCount: z.number().int().nonnegative(),
})
export type AreaDistributionItem = z.infer<typeof AreaDistributionItemSchema>

export const AdminDetailedDistributionStatsSchema = DistributionStatsSchema.extend({
  carbonCoverage: CarbonCoverageSchema,
  byCategory: z.array(CategoryDistributionItemSchema),
  byArea: z.array(AreaDistributionItemSchema),
})
export type AdminDetailedDistributionStats = z.infer<typeof AdminDetailedDistributionStatsSchema>

export const AdminExportPreviewSchema = z.object({
  rowCount: z.number().int().nonnegative(),
  columnCount: z.number().int().positive(),
  columns: z.array(z.string()),
  sampleRows: z.array(z.array(z.string())),
})
export type AdminExportPreview = z.infer<typeof AdminExportPreviewSchema>

export const CarbonFactorSchema = z.object({
  id: z.string(),
  category: z.string(),
  commodityName: z.string(),
  factorKgCo2ePerKg: z.number().positive(),
  source: z.string(),
  version: z.string(),
  updatedAt: z.string(),
})
export type CarbonFactor = z.infer<typeof CarbonFactorSchema>

export const AdminFarmerItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  phone: z.string(),
  organization: z.string().optional(),
  farmerType: FarmerTypeSchema.optional(),
  primaryCommodities: z.array(CommodityCategorySchema).optional(),
  isVerifiedFarmer: z.boolean(),
  onboardingCompleted: z.boolean(),
  verificationStatus: FarmerVerificationStatusSchema,
  reviewNotes: z.string().nullable().optional(),
  identityReviewNote: z.string().nullable().optional(),
  farmReviewNote: z.string().nullable().optional(),
  profileReviewNote: z.string().nullable().optional(),
  reviewedAt: z.string().nullable().optional(),
  bankName: z.string().optional(),
  maskedAccountNumber: z.string().optional(),
  accountHolderName: z.string().optional(),
  areaName: z.string().optional(),
  createdAt: z.string(),
})
export type AdminFarmerItem = z.infer<typeof AdminFarmerItemSchema>

export const AdminFarmerDocumentsSchema = z.object({
  farmerId: z.string(),
  verificationStatus: FarmerVerificationStatusSchema,
  maskedIdCardNumber: z.string(),
  identityDocumentUrl: z.string().nullable(),
  farmPhotoUrl: z.string().nullable(),
  expiresAt: z.string(),
  reviewNotes: z.string().nullable(),
  identityReviewNote: z.string().nullable(),
  farmReviewNote: z.string().nullable(),
  profileReviewNote: z.string().nullable(),
})
export type AdminFarmerDocuments = z.infer<typeof AdminFarmerDocumentsSchema>

export const VerifyFarmerRequestSchema = z.object({
  farmerId: z.string().optional(),
  isVerifiedFarmer: z.boolean().optional(),
  status: FarmerVerificationStatusSchema.optional(),
  reviewNotes: z.string().trim().max(500).optional(),
  identityReviewNote: z.string().trim().max(500).optional(),
  farmReviewNote: z.string().trim().max(500).optional(),
  profileReviewNote: z.string().trim().max(500).optional(),
})
export type VerifyFarmerRequest = z.infer<typeof VerifyFarmerRequestSchema>

export const AdminOverviewKpisSchema = z.object({
  totalRescuedFoodKg: z.number().nonnegative(),
  totalDistributedWeightKg: z.number().nonnegative(),
  totalCompletedTransactions: z.number().nonnegative(),
  verifiedFarmersCount: z.number().nonnegative(),
  pendingVerificationsCount: z.number().nonnegative(),
  revisionNeededCount: z.number().nonnegative(),
  pendingPaymentsCount: z.number().nonnegative(),
  activeOrdersCount: z.number().nonnegative(),
  openComplaintsCount: z.number().nonnegative(),
})
export type AdminOverviewKpis = z.infer<typeof AdminOverviewKpisSchema>

export const AdminPriorityQueueItemSchema = z.object({
  id: z.string(),
  kind: z.enum(['verification', 'complaint', 'payment']),
  title: z.string(),
  subtitle: z.string(),
  status: z.string(),
  createdAt: z.string(),
  ageHours: z.number().nonnegative(),
  href: z.string(),
})
export type AdminPriorityQueueItem = z.infer<typeof AdminPriorityQueueItemSchema>

export const AdminGatewayHealthSchema = z.object({
  provider: z.string(),
  status: z.enum(['connected', 'degraded', 'unconfigured']),
  lastCheckedAt: z.string(),
  message: z.string(),
})
export type AdminGatewayHealth = z.infer<typeof AdminGatewayHealthSchema>

export const AdminActivityFeedItemSchema = z.object({
  id: z.string(),
  actorName: z.string(),
  action: z.string(),
  targetType: z.string(),
  targetId: z.string(),
  summary: z.string(),
  createdAt: z.string(),
})
export type AdminActivityFeedItem = z.infer<typeof AdminActivityFeedItemSchema>

export const AdminOverviewSchema = z.object({
  kpis: AdminOverviewKpisSchema,
  priorityQueue: z.array(AdminPriorityQueueItemSchema),
  gatewayHealth: AdminGatewayHealthSchema,
  activityFeed: z.array(AdminActivityFeedItemSchema),
})
export type AdminOverview = z.infer<typeof AdminOverviewSchema>

export const AdminOfferModerationItemSchema = z.object({
  id: z.string(),
  farmerId: z.string(),
  farmerName: z.string(),
  commodityName: z.string(),
  category: z.string(),
  pricePerKg: z.number(),
  availableStockKg: z.number(),
  reservedStockKg: z.number(),
  soldStockKg: z.number(),
  pickupAddressArea: z.string(),
  orderDeadline: z.string(),
  status: OfferStatusSchema,
})
export type AdminOfferModerationItem = z.infer<typeof AdminOfferModerationItemSchema>

export const ModerateOfferRequestSchema = z
  .object({
    status: z.enum(['active', 'closed']),
    reason: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'closed' && (!data.reason || data.reason.trim().length < 10)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Alasan penutupan penawaran wajib diisi minimal 10 karakter',
      })
    }
  })
export type ModerateOfferRequest = z.infer<typeof ModerateOfferRequestSchema>

export const AdminOrderItemSchema = z.object({
  id: z.string(),
  commodityName: z.string(),
  buyerName: z.string(),
  farmerName: z.string(),
  storeName: z.string(),
  quantityKg: z.number().positive(),
  pricePerKg: z.number().positive(),
  totalPrice: z.number().positive(),
  confirmedWeightKg: z.number().nonnegative().nullable().optional(),
  status: OrderStatusSchema,
  scheduleDate: z.string(),
  scheduleSlot: z.string(),
  proposedScheduleSlot: z.string().nullable().optional(),
  scheduleProposalStatus: z.enum(['none', 'pending', 'accepted', 'rejected']),
  hasDispute: z.boolean(),
  hasAnomaly: z.boolean(),
  paymentStatus: z.string().optional(),
  paymentDeadlineAt: z.string(),
  receiptConfirmedAt: z.string().nullable().optional(),
  createdAt: z.string(),
})
export type AdminOrderItem = z.infer<typeof AdminOrderItemSchema>

export const AdminOrderTimelineItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  timestamp: z.string(),
  status: z.enum(['completed', 'current', 'pending']),
})
export type AdminOrderTimelineItem = z.infer<typeof AdminOrderTimelineItemSchema>

export const AdminOrderComplaintSchema = z.object({
  id: z.string(),
  type: z.string(),
  status: z.string(),
  description: z.string(),
  createdAt: z.string(),
})
export type AdminOrderComplaint = z.infer<typeof AdminOrderComplaintSchema>

export const AdminOrderDetailSchema = AdminOrderItemSchema.extend({
  contactName: z.string().nullable().optional(),
  contactPhone: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  pickupAddressSnapshot: z.string(),
  weightDiscrepancyNote: z.string().nullable().optional(),
  restockDecision: z.string().nullable().optional(),
  restockNote: z.string().nullable().optional(),
  timeline: z.array(AdminOrderTimelineItemSchema),
  complaints: z.array(AdminOrderComplaintSchema),
  paymentAttempts: z.array(
    z.object({
      id: z.string(),
      providerOrderId: z.string(),
      amount: z.number(),
      status: z.string(),
      method: z.string().nullable().optional(),
      createdAt: z.string(),
    })
  ),
})
export type AdminOrderDetail = z.infer<typeof AdminOrderDetailSchema>

export const AdminUserItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
  phone: z.string(),
  role: UserRoleSchema,
  organization: z.string().optional(),
  isVerifiedFarmer: z.boolean().optional(),
  orderCount: z.number().int().nonnegative().optional(),
  offerCount: z.number().int().nonnegative().optional(),
  createdAt: z.string(),
})
export type AdminUserItem = z.infer<typeof AdminUserItemSchema>

export const PaymentAttemptStatusSchema = z.enum([
  'unpaid',
  'pending',
  'paid',
  'failed',
  'expired',
  'refunded',
  'anomaly',
])
export type PaymentAttemptStatus = z.infer<typeof PaymentAttemptStatusSchema>

export const AdminPaymentItemSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  buyerName: z.string(),
  farmerName: z.string(),
  storeName: z.string(),
  commodityName: z.string(),
  providerOrderId: z.string(),
  providerTransactionId: z.string().nullable().optional(),
  amount: z.number(),
  method: z.string().nullable().optional(),
  status: PaymentAttemptStatusSchema,
  providerStatus: z.string().nullable().optional(),
  isAnomaly: z.boolean(),
  anomalyReason: z.string().nullable().optional(),
  paidAt: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  lastSyncedAt: z.string().nullable().optional(),
  createdAt: z.string(),
})
export type AdminPaymentItem = z.infer<typeof AdminPaymentItemSchema>

export const AdminPaymentEventItemSchema = z.object({
  id: z.string(),
  eventType: z.string(),
  status: z.string(),
  isAnomaly: z.boolean(),
  createdAt: z.string(),
  summary: z.string(),
})
export type AdminPaymentEventItem = z.infer<typeof AdminPaymentEventItemSchema>

export const AdminPaymentDetailSchema = AdminPaymentItemSchema.extend({
  events: z.array(AdminPaymentEventItemSchema),
  rawStatusResponse: z.record(z.string(), z.unknown()).nullable().optional(),
})
export type AdminPaymentDetail = z.infer<typeof AdminPaymentDetailSchema>

export const AdminPaymentReconcileResponseSchema = z.object({
  paymentId: z.string(),
  providerOrderId: z.string(),
  previousStatus: PaymentAttemptStatusSchema,
  currentStatus: PaymentAttemptStatusSchema,
  syncedAt: z.string(),
  matched: z.boolean(),
  note: z.string(),
})
export type AdminPaymentReconcileResponse = z.infer<typeof AdminPaymentReconcileResponseSchema>

export const RefundStatusSchema = z.enum(['pending', 'processing', 'completed', 'failed'])
export type RefundStatus = z.infer<typeof RefundStatusSchema>

export const RefundMethodSchema = z.enum(['gateway', 'manual_transfer'])
export type RefundMethod = z.infer<typeof RefundMethodSchema>

export const AdminRefundItemSchema = z.object({
  id: z.string(),
  complaintId: z.string(),
  orderId: z.string(),
  commodityName: z.string(),
  buyerName: z.string(),
  referenceCode: z.string(),
  amountIdr: z.number().int().positive(),
  reason: z.string(),
  status: RefundStatusSchema,
  refundMethod: RefundMethodSchema,
  processedByName: z.string().nullable().optional(),
  confirmedAt: z.string().nullable().optional(),
  createdAt: z.string(),
})
export type AdminRefundItem = z.infer<typeof AdminRefundItemSchema>

export const AdminComplaintItemSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  commodityName: z.string(),
  buyerName: z.string(),
  farmerName: z.string(),
  storeName: z.string(),
  type: ComplaintTypeSchema,
  status: ComplaintStatusSchema,
  description: z.string(),
  resolutionNote: z.string().nullable().optional(),
  orderTotalPrice: z.number().int().positive(),
  orderQuantityKg: z.number().positive(),
  confirmedWeightKg: z.number().nonnegative().nullable().optional(),
  weightDifferenceKg: z.number().optional(),
  estimatedRefundAmount: z.number().optional(),
  requiresRefund: z.boolean(),
  hasActiveRefund: z.boolean(),
  refundStatus: RefundStatusSchema.nullable().optional(),
  createdAt: z.string(),
})
export type AdminComplaintItem = z.infer<typeof AdminComplaintItemSchema>

export const AdminComplaintMessageSchema = z.object({
  id: z.string(),
  senderRole: z.enum(['admin', 'buyer', 'farmer']),
  senderName: z.string(),
  message: z.string(),
  createdAt: z.string(),
})
export type AdminComplaintMessage = z.infer<typeof AdminComplaintMessageSchema>

export const AdminComplaintAttachmentSchema = z.object({
  id: z.string(),
  url: z.string(),
  fileName: z.string(),
  fileType: z.string(),
  createdAt: z.string(),
})
export type AdminComplaintAttachment = z.infer<typeof AdminComplaintAttachmentSchema>

export const AdminComplaintDetailSchema = AdminComplaintItemSchema.extend({
  messages: z.array(AdminComplaintMessageSchema),
  attachments: z.array(AdminComplaintAttachmentSchema),
  refunds: z.array(AdminRefundItemSchema),
})
export type AdminComplaintDetail = z.infer<typeof AdminComplaintDetailSchema>

export const AdminAuditLogItemSchema = z.object({
  id: z.string(),
  actorId: z.string(),
  actorName: z.string(),
  actorEmail: z.string(),
  actorRole: z.string().optional(),
  action: z.string(),
  targetType: z.string(),
  targetId: z.string(),
  beforeState: z.record(z.string(), z.unknown()).nullable().optional(),
  afterState: z.record(z.string(), z.unknown()).nullable().optional(),
  createdAt: z.string(),
})
export type AdminAuditLogItem = z.infer<typeof AdminAuditLogItemSchema>

export const AdminAuditLogListResponseSchema = z.object({
  items: z.array(AdminAuditLogItemSchema),
  total: z.number().int().nonnegative(),
})
export type AdminAuditLogListResponse = z.infer<typeof AdminAuditLogListResponseSchema>
