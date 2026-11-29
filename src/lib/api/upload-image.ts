import { z } from 'zod'
import { apiClient } from '@/lib/api/client'
import type { UploadPurpose } from '@/lib/server/storage/uploads.dto'
import { validateImageFile, validateImageMagicBytes } from '@/lib/validation/file-upload'

const PresignUploadResponseSchema = z.object({
  uploadUrl: z.string().url(),
  objectKey: z.string().min(1),
  publicUrl: z.string().url().nullable(),
  expiresInSeconds: z.number().int().positive(),
})

export async function uploadImageToR2(
  file: File,
  purpose: UploadPurpose
): Promise<{ objectKey: string; publicUrl: string | null }> {
  const metaError = validateImageFile(file)
  if (metaError) {
    throw new Error(metaError)
  }

  const headerBuffer = await file.slice(0, 12).arrayBuffer()
  const headerBytes = new Uint8Array(headerBuffer)
  if (!validateImageMagicBytes(headerBytes, file.type)) {
    throw new Error('Isi berkas gambar tidak sesuai dengan tipe format yang dipilih.')
  }

  const presign = await apiClient('/api/uploads/presign', PresignUploadResponseSchema, {
    method: 'POST',
    body: JSON.stringify({
      purpose,
      mimeType: file.type,
      sizeBytes: file.size,
    }),
  })

  const uploadRes = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
    },
    body: file,
  })

  if (!uploadRes.ok) {
    throw new Error('Gagal mengunggah berkas ke penyimpanan media.')
  }

  return {
    objectKey: presign.objectKey,
    publicUrl: presign.publicUrl,
  }
}
