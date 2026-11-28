import { z } from 'zod'

export const FarmerIdParamsSchema = z.object({
  farmerId: z.string().uuid('ID petani harus berupa UUID yang valid'),
})

export const FarmIdParamsSchema = z.object({
  farmId: z.string().uuid('ID kebun harus berupa UUID yang valid'),
})

export const UpdateFarmerStoreBodySchema = z.object({
  storeName: z.string().trim().min(2).max(120).optional(),
  bio: z.string().trim().max(500).nullable().optional(),
  logoUrl: z.string().url().nullable().optional(),
  coverUrl: z.string().url().nullable().optional(),
  areaName: z.string().trim().min(2).max(120).optional(),
  operatingHours: z.string().trim().max(120).nullable().optional(),
  pickupInstructions: z.string().trim().max(500).nullable().optional(),
  isOpen: z.boolean().optional(),
})

export const ToggleFeaturedOfferBodySchema = z.object({
  offerId: z.string().uuid(),
  featured: z.boolean(),
})

export const UpdateFarmerBankAccountBodySchema = z.object({
  bankName: z.string().trim().min(2).max(60),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{8,20}$/, 'Nomor rekening harus 8–20 digit'),
  accountHolderName: z.string().trim().min(3).max(120),
})

export const SaveFarmerFarmBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  areaName: z.string().trim().min(2).max(120),
  fullAddress: z.string().trim().min(5).max(300),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  commodities: z.array(z.string().trim().min(1)).max(30).default([]),
  pickupNotes: z.string().trim().max(500).nullable().optional(),
  isPrimary: z.boolean().optional(),
})

export type UpdateFarmerStoreBodyDTO = z.infer<typeof UpdateFarmerStoreBodySchema>
export type ToggleFeaturedOfferBodyDTO = z.infer<typeof ToggleFeaturedOfferBodySchema>
export type UpdateFarmerBankAccountBodyDTO = z.infer<typeof UpdateFarmerBankAccountBodySchema>
export type SaveFarmerFarmBodyDTO = z.infer<typeof SaveFarmerFarmBodySchema>

export interface PublicFarmerStoreDTO {
  farmerId: string
  farmerName: string
  isVerifiedFarmer: boolean
  storeName: string
  bio: string | null
  logoUrl: string | null
  coverUrl: string | null
  areaName: string
  operatingHours: string | null
  pickupInstructions: string | null
  isOpen: boolean
  featuredOfferIds: string[]
}

export interface OwnerFarmerBankAccountDTO {
  bankName: string
  accountNumber: string
  accountHolderName: string
  isVerified: boolean
}

export interface OwnerFarmerFarmDTO {
  id: string
  name: string
  areaName: string
  fullAddress: string
  latitude: number
  longitude: number
  commodities: string[]
  pickupNotes: string | null
  isPrimary: boolean
}
