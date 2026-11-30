import { z } from 'zod'
import type { AccountPreferences } from '@/types/api/auth'

export const AddressIdParamsSchema = z.object({
  addressId: z.string().check(z.uuid({ error: 'ID alamat harus berupa UUID yang valid' })),
})

export const UpdateProfileBodySchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.union([z.literal(''), z.string().trim().min(9).max(20)]).optional(),
  organization: z.string().trim().max(120).nullable().optional(),
  avatarUrl: z.string().trim().max(3000000).nullable().optional(),
  preferences: z
    .object({
      notifyExpiringOffers: z.boolean().optional(),
      notifyPriceDrops: z.boolean().optional(),
      notifyOrderUpdates: z.boolean().optional(),
      notifyNeedsBoard: z.boolean().optional(),
      preferredCategories: z.array(z.string().trim().min(1)).max(20).optional(),
      maxRadiusKm: z.int().min(1).max(200).optional(),
      orderStatusUpdates: z.boolean().optional(),
      harvestReminders: z.boolean().optional(),
      reminderRadiusKm: z.int().min(1).max(200).optional(),
      marketingEmails: z.boolean().optional(),
      showOrganizationOnReceipts: z.boolean().optional(),
    })
    .optional(),
})

export const SaveAddressBodySchema = z.object({
  id: z.uuid().optional(),
  label: z.string().trim().min(2).max(60),
  areaName: z.string().trim().min(3).max(120),
  fullAddress: z.string().trim().min(8).max(300),
  latitude: z.number().min(-90).max(90).default(-6.2),
  longitude: z.number().min(-180).max(180).default(106.816666),
  setAsDefault: z.boolean().optional(),
  notes: z.string().trim().max(300).nullable().optional(),
})

export const VerifyPhoneBodySchema = z
  .object({
    phone: z.string().trim().min(9).max(20),
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, { error: 'Kode verifikasi harus 6 digit' })
      .optional(),
    otpCode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, { error: 'Kode verifikasi harus 6 digit' })
      .optional(),
  })
  .refine((data) => Boolean(data.code || data.otpCode), {
    error: 'Kode verifikasi wajib diisi',
    path: ['code'],
  })
  .transform((data) => ({
    phone: data.phone,
    code: data.code ?? data.otpCode ?? '',
  }))

export type AddressIdParamsDTO = z.output<typeof AddressIdParamsSchema>
export type UpdateProfileBodyDTO = z.output<typeof UpdateProfileBodySchema>
export type SaveAddressBodyDTO = z.output<typeof SaveAddressBodySchema>
export type VerifyPhoneBodyDTO = z.output<typeof VerifyPhoneBodySchema>

export interface OwnerAddressDTO {
  id: string
  label: string
  areaName: string
  fullAddress: string
  latitude: number
  longitude: number
  isDefault: boolean
  notes?: string
}

export interface OwnerProfileDTO {
  id: string
  role: 'buyer' | 'farmer' | 'admin'
  name: string
  email: string
  phone: string
  isEmailVerified?: boolean
  emailVerifiedAt?: string | null
  isPhoneVerified: boolean
  organization?: string
  avatarUrl?: string
  isVerifiedFarmer: boolean
  onboardingCompleted?: boolean
  addresses: OwnerAddressDTO[]
  preferences?: AccountPreferences
  createdAt: string
  updatedAt: string
}
