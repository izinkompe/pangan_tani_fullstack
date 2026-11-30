import { z } from 'zod'

export const OrderIdParamsSchema = z.object({
  id: z.string().check(z.uuid({ error: 'ID pesanan harus berupa UUID yang valid' })),
})

export const OrderListQuerySchema = z.object({
  status: z
    .enum([
      'pending_payment',
      'payment_submitted',
      'processing',
      'ready_for_pickup',
      'completed',
      'cancelled',
      'disputed',
    ])
    .optional(),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  farmId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
})

export const CreateOrderBodySchema = z.object({
  offerId: z.uuid(),
  quantityKg: z.number().positive(),
  scheduleSlotId: z.uuid(),
  acceptedPricePerKg: z.int().positive().optional(),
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
  reason: z.string().trim().max(300).optional(),
})

export const ConfirmReceiptBodySchema = z.object({
  confirmedWeightKg: z.number().positive(),
  note: z.string().trim().max(500).optional(),
})

export const FarmerProposeScheduleBodySchema = z.object({
  slotId: z.uuid().optional(),
  date: z.string().trim().min(8).max(20),
  startTime: z.string().trim().min(4).max(10),
  endTime: z.string().trim().min(4).max(10),
  reason: z.string().trim().min(5, { error: 'Tuliskan alasan perubahan jadwal' }).max(300),
})

export const FarmerRestockDecisionBodySchema = z.object({
  decision: z.enum(['restocked', 'discarded']),
  note: z.string().trim().max(240).optional(),
})

export type OrderListQueryDTO = z.output<typeof OrderListQuerySchema>
export type CreateOrderBodyDTO = z.output<typeof CreateOrderBodySchema>
export type RespondScheduleProposalBodyDTO = z.output<typeof RespondScheduleProposalBodySchema>
export type ConfirmReceiptBodyDTO = z.output<typeof ConfirmReceiptBodySchema>
export type FarmerProposeScheduleBodyDTO = z.output<typeof FarmerProposeScheduleBodySchema>
export type FarmerRestockDecisionBodyDTO = z.output<typeof FarmerRestockDecisionBodySchema>

export interface OwnerOrderDTO {
  id: string
  offerId: string
  buyerId: string
  farmerId: string
  farmerName?: string
  farmId?: string
  status:
    | 'pending_payment'
    | 'payment_submitted'
    | 'processing'
    | 'ready_for_pickup'
    | 'completed'
    | 'cancelled'
    | 'disputed'
  commodityName: string
  pricePerKg: number
  quantityKg: number
  totalPrice: number
  confirmedWeightKg?: number
  receiptConfirmedAt?: string
  weightDiscrepancyNote?: string
  restockDecision?: 'restocked' | 'discarded'
  restockDecidedAt?: string
  restockNote?: string
  scheduleSlot: { id: string; date: string; startTime: string; endTime: string }
  proposedScheduleSlot?: { id: string; date: string; startTime: string; endTime: string }
  scheduleProposalStatus?: 'pending' | 'accepted' | 'rejected'
  scheduleProposalNote?: string
  pickupLocation: {
    address: string
    latitude: number
    longitude: number
    notes?: string
  }
  bankAccount: { bankName: string; accountNumber: string; accountHolderName: string }
  buyerAddress?: { label: string; areaName: string; fullAddress: string }
  buyerContactName?: string
  buyerContactPhone?: string
  notes?: string
  paymentDeadline: string
  createdAt: string
  updatedAt: string
}
