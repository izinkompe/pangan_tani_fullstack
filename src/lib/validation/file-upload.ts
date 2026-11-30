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

export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array
): (typeof ALLOWED_IMAGE_MIME_TYPES)[number] | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  return null
}

export function validateImageMagicBytes(bytes: Uint8Array, declaredMime: string): boolean {
  const detected = detectImageMimeFromMagicBytes(bytes)
  return detected !== null && detected === declaredMime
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

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  const kb = bytes / 1024
  if (kb < 1024) {
    return `${Math.round(kb)} KB`
  }
  return `${(kb / 1024).toFixed(1)} MB`
}
