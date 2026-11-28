import { z } from 'zod'

export const MAX_IMAGE_UPLOAD_MB = 2
export const MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_MB * 1024 * 1024

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const ALLOWED_DOCUMENT_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png'] as const

export const IMAGE_UPLOAD_ACCEPT = ALLOWED_IMAGE_MIME_TYPES.join(',')
export const DOCUMENT_IMAGE_ACCEPT = ALLOWED_DOCUMENT_IMAGE_MIME_TYPES.join(',')

export interface UploadFileInput {
  name: string
  type: string
  size: number
}

export interface ValidateImageFileOptions {
  allowedTypes?: readonly string[]
  maxBytes?: number
  requiredMessage?: string
  formatMessage?: string
  invalidSizeMessage?: string
  maxSizeMessage?: string
}

export function validateImageFile(
  file: UploadFileInput | null,
  options: ValidateImageFileOptions = {}
): string | null {
  const allowedTypes = options.allowedTypes ?? ALLOWED_IMAGE_MIME_TYPES
  const maxBytes = options.maxBytes ?? MAX_IMAGE_UPLOAD_BYTES

  if (!file) {
    return options.requiredMessage ?? 'Pilih file gambar terlebih dahulu.'
  }

  if (!allowedTypes.includes(file.type)) {
    return options.formatMessage ?? 'Format foto harus JPG, PNG, atau WebP.'
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return options.invalidSizeMessage ?? 'Ukuran file tidak valid.'
  }

  if (file.size > maxBytes) {
    return options.maxSizeMessage ?? `Ukuran file maksimal ${MAX_IMAGE_UPLOAD_MB} MB.`
  }

  return null
}

export const ImageUploadMetaSchema = z.object({
  name: z.string().trim().min(1, 'Berkas wajib diunggah'),
  type: z.enum(ALLOWED_IMAGE_MIME_TYPES, {
    message: 'Format foto harus JPG, PNG, atau WebP',
  }),
  size: z
    .number()
    .positive('Ukuran file tidak valid')
    .max(MAX_IMAGE_UPLOAD_BYTES, `Ukuran foto maksimal ${MAX_IMAGE_UPLOAD_MB} MB`),
})
export type ImageUploadMeta = z.infer<typeof ImageUploadMetaSchema>
