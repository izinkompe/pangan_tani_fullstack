import { z } from 'zod'

export const SubmitPaymentProofBodySchema = z.object({
  proofObjectKey: z.string().trim().min(1).max(300),
  notes: z.string().trim().max(500).optional(),
})

export type SubmitPaymentProofBodyDTO = z.output<typeof SubmitPaymentProofBodySchema>

export const MidtransWebhookPayloadSchema = z.object({
  order_id: z.string().trim().min(1).max(120),
  status_code: z.string().trim().min(1).max(16),
  gross_amount: z.string().trim().min(1).max(32),
  signature_key: z.string().trim().min(1).max(256),
  transaction_status: z.string().trim().min(1).max(64),
  fraud_status: z.string().trim().max(64).optional(),
  payment_type: z.string().trim().max(64).optional(),
  transaction_id: z.string().trim().max(120).optional(),
  transaction_time: z.string().trim().max(64).optional(),
  status_message: z.string().trim().max(256).optional(),
})

export type MidtransWebhookPayloadDTO = z.output<typeof MidtransWebhookPayloadSchema>

export type PaymentAttemptStatusDTO =
  'unpaid' | 'pending' | 'paid' | 'failed' | 'expired' | 'refunded' | 'anomaly'

export interface OwnerPaymentDetailDTO {
  id: string
  orderId: string
  status: 'pending' | 'under_review' | 'verified' | 'rejected' | 'expired'
  amount: number
  bankName: string
  accountNumber: string
  accountHolder: string
  paymentDeadline: string
  proofUrl: string | null
  notes: string | null
  rejectionReason: string | null
  verifiedAt: string | null
  updatedAt: string
  providerOrderId: string | null
  providerTransactionId: string | null
  snapToken: string | null
  snapRedirectUrl: string | null
  attemptStatus: PaymentAttemptStatusDTO | null
  providerStatus: string | null
  method: string | null
  expiresAt: string | null
  paidAt: string | null
  lastSyncedAt: string | null
  isAnomaly: boolean
  anomalyReason: string | null
  isMidtransConfigured: boolean
}

export interface PaymentSessionDTO {
  orderId: string
  attemptId: string
  providerOrderId: string
  snapToken: string
  snapRedirectUrl: string | null
  amount: number
  attemptStatus: PaymentAttemptStatusDTO
  expiresAt: string
  isSimulated: boolean
  reused: boolean
}

export interface PaymentSyncDTO {
  orderId: string
  orderStatus: string
  attemptStatus: PaymentAttemptStatusDTO | null
  providerOrderId: string | null
  providerStatus: string | null
  method: string | null
  paidAt: string | null
  isAnomaly: boolean
  anomalyReason: string | null
  syncedAt: string
}
