import { z } from 'zod'

export const FarmerVerificationDetailSchema = z.object({
  id: z.string(),
  farmerId: z.string(),
  status: z.enum(['pending', 'under_review', 'revision_needed', 'approved', 'rejected']),
  maskedIdCardNumber: z.string(),
  identityObjectKey: z.string(),
  farmObjectKey: z.string(),
  identityReadUrl: z.string().nullable(),
  farmReadUrl: z.string().nullable(),
  reviewNotes: z.string().optional(),
  identityReviewNote: z.string().optional(),
  farmReviewNote: z.string().optional(),
  profileReviewNote: z.string().optional(),
  reviewedAt: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type FarmerVerificationDetail = z.infer<typeof FarmerVerificationDetailSchema>

export const PatchFarmerVerificationBodySchema = z
  .object({
    idCardNumber: z
      .string()
      .trim()
      .regex(/^\d{16}$/, { error: 'Nomor KTP (NIK) harus berisi tepat 16 angka' })
      .optional(),
    identityObjectKey: z.string().trim().min(1).max(300).optional(),
    farmObjectKey: z.string().trim().min(1).max(300).optional(),
  })
  .refine((data) => Boolean(data.idCardNumber || data.identityObjectKey || data.farmObjectKey), {
    error: 'Pilih minimal satu berkas atau data yang ingin direvisi',
  })
export type PatchFarmerVerificationBodyDTO = z.output<typeof PatchFarmerVerificationBodySchema>

export function maskIdCardNumber(nik: string): string {
  const cleaned = nik.trim()
  if (cleaned.length <= 4) return cleaned
  return `${'*'.repeat(cleaned.length - 4)}${cleaned.slice(-4)}`
}
