import { z } from 'zod'

export const AdminFarmerIdParamsSchema = z.object({
  farmerId: z.string().uuid(),
})

export const AdminOfferIdParamsSchema = z.object({
  offerId: z.string().uuid(),
})

export const VerifyAdminFarmerBodySchema = z.object({
  isVerifiedFarmer: z.boolean(),
  reviewNotes: z.string().trim().max(500).optional(),
})

export const ModerateAdminOfferBodySchema = z.object({
  status: z.enum(['active', 'closed']),
})

export type VerifyAdminFarmerBodyDTO = z.infer<typeof VerifyAdminFarmerBodySchema>
export type ModerateAdminOfferBodyDTO = z.infer<typeof ModerateAdminOfferBodySchema>
