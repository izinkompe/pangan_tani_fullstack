import { z } from 'zod'

export const AdminFarmerIdParamsSchema = z.object({
  farmerId: z.uuid(),
})

export const AdminOfferIdParamsSchema = z.object({
  offerId: z.uuid(),
})

export const VerifyAdminFarmerBodySchema = z
  .object({
    isVerifiedFarmer: z.boolean().optional(),
    status: z.enum(['under_review', 'approved', 'revision_needed', 'rejected']).optional(),
    reviewNotes: z.string().trim().max(500).optional(),
    identityReviewNote: z.string().trim().max(500).optional(),
    farmReviewNote: z.string().trim().max(500).optional(),
    profileReviewNote: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === undefined && data.isVerifiedFarmer === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['status'],
        message: 'Status verifikasi atau keputusan harus diisi',
      })
    }
    const resolvedStatus = data.status ?? (data.isVerifiedFarmer ? 'approved' : 'rejected')
    if (resolvedStatus === 'revision_needed' || resolvedStatus === 'rejected') {
      const hasAnyNote = Boolean(
        data.reviewNotes?.trim() ||
        data.identityReviewNote?.trim() ||
        data.farmReviewNote?.trim() ||
        data.profileReviewNote?.trim()
      )
      if (!hasAnyNote) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reviewNotes'],
          message: 'Catatan peninjauan wajib diisi untuk permintaan revisi atau penolakan',
        })
      }
    }
  })

export const ModerateAdminOfferBodySchema = z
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

export const AdminOrderIdParamsSchema = z.object({
  orderId: z.uuid(),
})

export const AdminOrderQuerySchema = z.object({
  status: z
    .enum([
      'all',
      'pending_payment',
      'payment_submitted',
      'processing',
      'ready_for_pickup',
      'completed',
      'cancelled',
      'disputed',
    ])
    .optional(),
  farmerId: z.uuid().optional(),
  buyerId: z.uuid().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  anomalyOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  query: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  offset: z.coerce.number().int().nonnegative().optional().default(0),
})

export const AdminPaymentIdParamsSchema = z.object({
  paymentId: z.uuid(),
})

export const AdminPaymentQuerySchema = z.object({
  status: z
    .enum(['all', 'unpaid', 'pending', 'paid', 'failed', 'expired', 'refunded', 'anomaly'])
    .optional(),
  query: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  offset: z.coerce.number().int().nonnegative().optional().default(0),
})

export const AdminComplaintIdParamsSchema = z.object({
  complaintId: z.uuid(),
})

export const AdminComplaintQuerySchema = z.object({
  status: z.enum(['all', 'open', 'in_investigation', 'resolved', 'closed']).optional(),
  type: z
    .enum([
      'weight_discrepancy',
      'quality_issue',
      'pickup_failure',
      'cancellation_request',
      'other',
    ])
    .optional(),
  query: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  offset: z.coerce.number().int().nonnegative().optional().default(0),
})

export const UpdateAdminComplaintBodySchema = z.object({
  status: z.enum(['in_investigation', 'resolved', 'closed']),
  resolutionNote: z.string().trim().min(5).max(1000),
  requiresRefund: z.boolean().optional().default(false),
})

export const AdminRefundIdParamsSchema = z.object({
  refundId: z.uuid(),
})

export const CreateAdminRefundBodySchema = z.object({
  complaintId: z.uuid(),
  amountIdr: z.number().int().positive(),
  reason: z.string().trim().min(5).max(500),
  refundMethod: z.enum(['gateway', 'manual_transfer']).default('gateway'),
})

export const ConfirmAdminRefundBodySchema = z.object({
  referenceCode: z.string().trim().min(3).max(100).optional(),
  note: z.string().trim().max(500).optional(),
})

export const AdminStatsQuerySchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  category: z.string().optional(),
  area: z.string().optional(),
})

export const AdminExportStatsQuerySchema = AdminStatsQuerySchema.extend({
  format: z.enum(['preview', 'csv']).default('preview'),
})

export const AdminUserIdParamsSchema = z.object({
  userId: z.string().uuid(),
})

export const AdminUsersQuerySchema = z.object({
  role: z.enum(['all', 'admin', 'farmer', 'buyer']).optional(),
  query: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
  offset: z.coerce.number().int().nonnegative().optional().default(0),
})

export const UpdateAdminUserRoleBodySchema = z.object({
  role: z.enum(['admin', 'farmer', 'buyer']),
  reason: z.string().trim().min(10).max(500),
})

export const AdminAuditLogQuerySchema = z.object({
  action: z.string().optional(),
  targetType: z.string().optional(),
  actorId: z.string().uuid().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
})

export type VerifyAdminFarmerBodyDTO = z.output<typeof VerifyAdminFarmerBodySchema>
export type ModerateAdminOfferBodyDTO = z.output<typeof ModerateAdminOfferBodySchema>
export type AdminOrderIdParamsDTO = z.output<typeof AdminOrderIdParamsSchema>
export type AdminOrderQueryDTO = z.output<typeof AdminOrderQuerySchema>
export type AdminPaymentQueryDTO = z.output<typeof AdminPaymentQuerySchema>
export type AdminComplaintIdParamsDTO = z.output<typeof AdminComplaintIdParamsSchema>
export type AdminComplaintQueryDTO = z.output<typeof AdminComplaintQuerySchema>
export type UpdateAdminComplaintBodyDTO = z.output<typeof UpdateAdminComplaintBodySchema>
export type AdminRefundIdParamsDTO = z.output<typeof AdminRefundIdParamsSchema>
export type CreateAdminRefundBodyDTO = z.output<typeof CreateAdminRefundBodySchema>
export type ConfirmAdminRefundBodyDTO = z.output<typeof ConfirmAdminRefundBodySchema>
export type AdminStatsQueryDTO = z.output<typeof AdminStatsQuerySchema>
export type AdminExportStatsQueryDTO = z.output<typeof AdminExportStatsQuerySchema>
export type AdminUserIdParamsDTO = z.output<typeof AdminUserIdParamsSchema>
export type AdminUsersQueryDTO = z.output<typeof AdminUsersQuerySchema>
export type UpdateAdminUserRoleBodyDTO = z.output<typeof UpdateAdminUserRoleBodySchema>
export type AdminAuditLogQueryDTO = z.output<typeof AdminAuditLogQuerySchema>
