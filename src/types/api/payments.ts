import { z } from 'zod'

export const PaymentStatusSchema = z.enum([
  'pending',
  'under_review',
  'verified',
  'rejected',
  'expired',
  'approved',
])
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>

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

export const PaymentDetailSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  amount: z.number().positive(),
  status: PaymentStatusSchema,
  bankName: z.string(),
  accountNumber: z.string(),
  accountHolder: z.string(),
  paymentDeadline: z.string(),
  proofUrl: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  rejectionReason: z.string().nullable().optional(),
  verifiedAt: z.string().nullable().optional(),
  updatedAt: z.string(),
  providerOrderId: z.string().nullable().optional(),
  providerTransactionId: z.string().nullable().optional(),
  snapToken: z.string().nullable().optional(),
  snapRedirectUrl: z.string().nullable().optional(),
  attemptStatus: PaymentAttemptStatusSchema.nullable().optional(),
  providerStatus: z.string().nullable().optional(),
  method: z.string().nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  paidAt: z.string().nullable().optional(),
  lastSyncedAt: z.string().nullable().optional(),
  isAnomaly: z.boolean().optional(),
  anomalyReason: z.string().nullable().optional(),
  isMidtransConfigured: z.boolean().optional(),
})
export type PaymentDetail = z.infer<typeof PaymentDetailSchema>

export const PaymentSessionResponseSchema = z.object({
  orderId: z.string(),
  attemptId: z.string(),
  providerOrderId: z.string(),
  snapToken: z.string(),
  snapRedirectUrl: z.string().nullable(),
  amount: z.number().int().positive(),
  attemptStatus: PaymentAttemptStatusSchema,
  expiresAt: z.string(),
  isSimulated: z.boolean(),
  reused: z.boolean(),
})
export type PaymentSessionResponse = z.infer<typeof PaymentSessionResponseSchema>

export const PaymentSyncResponseSchema = z.object({
  orderId: z.string(),
  orderStatus: z.string(),
  attemptStatus: PaymentAttemptStatusSchema.nullable(),
  providerOrderId: z.string().nullable(),
  providerStatus: z.string().nullable(),
  method: z.string().nullable(),
  paidAt: z.string().nullable(),
  isAnomaly: z.boolean(),
  anomalyReason: z.string().nullable(),
  syncedAt: z.string(),
})
export type PaymentSyncResponse = z.infer<typeof PaymentSyncResponseSchema>

export const SubmitPaymentProofSchema = z.object({
  proofObjectKey: z.string().optional(),
  proofUrl: z.string().optional(),
  notes: z.string().optional(),
})
export type SubmitPaymentProof = z.infer<typeof SubmitPaymentProofSchema>

export const VerifyPaymentRequestSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  reason: z.string().optional(),
})
export type VerifyPaymentRequest = z.infer<typeof VerifyPaymentRequestSchema>
