import { z } from 'zod'

export const OrderIdParamsSchema = z.object({
  id: z.string().uuid('ID pesanan harus berupa UUID yang valid'),
})

export const OrderListQuerySchema = z.object({
  status: z
    .enum([
      'pending_payment',
      'payment_submitted',
      'payment_verified',
      'ready_for_pickup',
      'completed',
      'cancelled',
      'disputed',
    ])
    .optional(),
})

export const CreateOrderBodySchema = z.object({
  offerId: z.string().uuid(),
  quantityKg: z.number().positive(),
  scheduleSlotId: z.string().uuid(),
  acceptedPricePerKg: z.number().int().positive().optional(),
  contactName: z.string().trim().min(2).max(120).optional(),
  contactPhone: z.string().trim().min(9).max(20).optional(),
  notes: z.string().trim().max(500).optional(),
  buyerAddress: z
    .object({
      label: z.string().trim().min(2).max(60),
      areaName: z.string().trim().min(2).max(120),
      fullAddress: z.string().trim().min(5).max(300),
    })
    .optional(),
})

export const RespondScheduleProposalBodySchema = z.object({
  action: z.enum(['accept', 'reject']),
})

export const ConfirmReceiptBodySchema = z.object({
  confirmedWeightKg: z.number().positive(),
  note: z.string().trim().max(500).optional(),
})

export const FarmerProposeScheduleBodySchema = z.object({
  slotId: z.string().uuid().optional(),
  date: z.string().trim().min(8).max(20),
  startTime: z.string().trim().min(4).max(10),
  endTime: z.string().trim().min(4).max(10),
})

export const FarmerRestockDecisionBodySchema = z.object({
  restockKg: z.number().nonnegative(),
  reason: z.string().trim().min(3).max(300).optional(),
})

export type OrderListQueryDTO = z.infer<typeof OrderListQuerySchema>
export type CreateOrderBodyDTO = z.infer<typeof CreateOrderBodySchema>
export type RespondScheduleProposalBodyDTO = z.infer<typeof RespondScheduleProposalBodySchema>
export type ConfirmReceiptBodyDTO = z.infer<typeof ConfirmReceiptBodySchema>
export type FarmerProposeScheduleBodyDTO = z.infer<typeof FarmerProposeScheduleBodySchema>
export type FarmerRestockDecisionBodyDTO = z.infer<typeof FarmerRestockDecisionBodySchema>

export interface OwnerOrderDTO {
  id: string
  offerId: string
  buyerId: string
  farmerId: string
  status:
    | 'pending_payment'
    | 'payment_submitted'
    | 'payment_verified'
    | 'ready_for_pickup'
    | 'completed'
    | 'cancelled'
    | 'disputed'
  commodityName: string
  pricePerKg: number
  quantityKg: number
  totalPrice: number
  confirmedWeightKg: number | null
  weightDiscrepancyNote: string | null
  scheduleSlot: { id: string; date: string; startTime: string; endTime: string }
  proposedScheduleSlot: { id: string; date: string; startTime: string; endTime: string } | null
  scheduleProposalStatus: 'none' | 'pending' | 'accepted' | 'rejected'
  bankAccount: { bankName: string; accountNumber: string; accountHolderName: string }
  pickupAddress: string
  buyerAddress: { label: string; areaName: string; fullAddress: string } | null
  contactName: string | null
  contactPhone: string | null
  notes: string | null
  paymentDeadlineAt: string
  createdAt: string
  updatedAt: string
}
