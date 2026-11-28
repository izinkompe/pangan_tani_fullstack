import { z } from 'zod'

export const SubmitPaymentProofBodySchema = z.object({
  proofObjectKey: z.string().trim().min(1).max(300),
  notes: z.string().trim().max(500).optional(),
})

export type SubmitPaymentProofBodyDTO = z.output<typeof SubmitPaymentProofBodySchema>

export interface OwnerPaymentDetailDTO {
  id: string
  orderId: string
  status: 'pending' | 'under_review' | 'verified' | 'rejected' | 'expired'
  amount: number
  proofUrl: string | null
  notes: string | null
  rejectionReason: string | null
  verifiedAt: string | null
  updatedAt: string
}
