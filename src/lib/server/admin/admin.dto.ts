import { z } from 'zod'

export const AdminFarmerIdParamsSchema = z.object({
  farmerId: z.uuid(),
})

export const AdminOfferIdParamsSchema = z.object({
  offerId: z.uuid(),
})

export const VerifyAdminFarmerBodySchema = z.object({
  isVerifiedFarmer: z.boolean(),
  reviewNotes: z.string().trim().max(500).optional(),
})

export const ModerateAdminOfferBodySchema = z.object({
  status: z.enum(['active', 'closed']),
})

export type VerifyAdminFarmerBodyDTO = z.output<typeof VerifyAdminFarmerBodySchema>
export type ModerateAdminOfferBodyDTO = z.output<typeof ModerateAdminOfferBodySchema>
