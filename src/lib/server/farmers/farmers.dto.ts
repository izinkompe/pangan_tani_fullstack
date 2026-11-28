import { z } from 'zod'
import { CommodityCategorySchema } from '@/types/api/auth'

export const FarmerIdParamsSchema = z.object({
  farmerId: z.string().check(z.uuid({ error: 'ID petani harus berupa UUID yang valid' })),
})

export const FarmIdParamsSchema = z.object({
  farmId: z.string().check(z.uuid({ error: 'ID kebun harus berupa UUID yang valid' })),
})

const SafeImageRefSchema = z
  .string()
  .trim()
  .max(500)
  .refine((value) => /^https:\/\/.+/.test(value) || value.startsWith('/api/uploads/'), {
    error: 'URL gambar harus menggunakan HTTPS atau jalur unggahan internal',
  })

export const UpdateFarmerStoreBodySchema = z.object({
  storeName: z.string().trim().min(3).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  publicPickupNotes: z.string().trim().max(240).optional(),
  primaryCommodities: z.array(CommodityCategorySchema).max(5).optional(),
  logoImage: SafeImageRefSchema.nullable().optional(),
  coverImage: SafeImageRefSchema.nullable().optional(),
})

export const ToggleFeaturedOfferBodySchema = z.object({
  offerId: z.uuid(),
  featured: z.boolean(),
})

export const UpdateFarmerBankAccountBodySchema = z.object({
  bankName: z.string().trim().min(2).max(60),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{8,20}$/, { error: 'Nomor rekening harus 8–20 digit' }),
  accountHolderName: z.string().trim().min(3).max(120),
})

export const SaveFarmerFarmBodySchema = z.object({
  name: z.string().trim().min(3, { error: 'Nama kebun minimal 3 karakter' }).max(100),
  areaName: z.string().trim().min(3, { error: 'Isi kecamatan atau kabupaten' }).max(120),
  fullAddress: z.string().trim().min(8, { error: 'Alamat lengkap minimal 8 karakter' }).max(300),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  primaryCommodities: z.array(CommodityCategorySchema).min(1).max(5),
  pickupNotes: z.string().trim().max(240).optional(),
  status: z.enum(['active', 'archived']).optional(),
  isPrimary: z.boolean().optional(),
})

export type UpdateFarmerStoreBodyDTO = z.output<typeof UpdateFarmerStoreBodySchema>
export type ToggleFeaturedOfferBodyDTO = z.output<typeof ToggleFeaturedOfferBodySchema>
export type UpdateFarmerBankAccountBodyDTO = z.output<typeof UpdateFarmerBankAccountBodySchema>
export type SaveFarmerFarmBodyDTO = z.output<typeof SaveFarmerFarmBodySchema>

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

export interface OwnerFarmerStoreDTO {
  farmerId: string
  storeName: string
  description: string
  publicPickupNotes: string
  primaryCommodities: z.infer<typeof CommodityCategorySchema>[]
  featuredOfferIds: string[]
  logoImage?: string
  coverImage?: string
  updatedAt: string
}

export interface OwnerFarmerBankAccountDTO {
  bankName: string
  accountNumber: string
  accountHolderName: string
  isVerified: boolean
}

export interface OwnerFarmerFarmDTO {
  id: string
  farmerId: string
  name: string
  areaName: string
  fullAddress: string
  latitude?: number
  longitude?: number
  primaryCommodities: z.infer<typeof CommodityCategorySchema>[]
  pickupNotes?: string
  status: 'active' | 'archived'
  createdAt: string
  updatedAt: string
}
