import { z } from 'zod'
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_UPLOAD_BYTES } from '@/lib/validation/file-upload'

export const UploadPurposeSchema = z.enum([
  'avatar',
  'store_logo',
  'store_cover',
  'offer_photo',
  'farmer_identity',
  'farmer_farm_doc',
  'payment_proof',
  'complaint_attachment',
])

export const PresignUploadBodySchema = z.object({
  purpose: UploadPurposeSchema,
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  sizeBytes: z
    .int()
    .positive({ error: 'Ukuran berkas tidak valid' })
    .max(MAX_IMAGE_UPLOAD_BYTES, { error: 'Ukuran gambar maksimal 2 MB' }),
})

export const UploadKeyParamsSchema = z.object({
  key: z.string().trim().min(1).max(300),
})

export type UploadPurpose = z.infer<typeof UploadPurposeSchema>
export type PresignUploadBodyDTO = z.output<typeof PresignUploadBodySchema>

export interface PresignUploadResponseDTO {
  uploadUrl: string
  objectKey: string
  publicUrl: string | null
  expiresInSeconds: number
}
