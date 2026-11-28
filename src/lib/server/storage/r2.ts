import 'server-only'
import { randomUUID } from 'node:crypto'
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { ApiError } from '@/lib/api/errors'
import { env } from '@/lib/env'
import { MAX_IMAGE_UPLOAD_BYTES } from '@/lib/validation/file-upload'
import type { PresignUploadBodyDTO, PresignUploadResponseDTO, UploadPurpose } from './uploads.dto'

const PUBLIC_PURPOSES = new Set<UploadPurpose>([
  'avatar',
  'store_logo',
  'store_cover',
  'offer_photo',
])

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

let cachedS3: S3Client | null = null

export function isR2Configured(): boolean {
  return Boolean(
    env.CLOUDFLARE_ACCOUNT_ID &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY &&
    env.R2_PUBLIC_BUCKET &&
    env.R2_PRIVATE_BUCKET
  )
}

function getR2Client(): S3Client {
  if (
    !isR2Configured() ||
    !env.CLOUDFLARE_ACCOUNT_ID ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY
  ) {
    throw new ApiError(503, 'Penyimpanan media R2 belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
  }
  if (!cachedS3) {
    cachedS3 = new S3Client({
      region: 'auto',
      endpoint: `https://${env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    })
  }
  return cachedS3
}

export async function createPresignedUpload(
  userId: string,
  input: PresignUploadBodyDTO
): Promise<PresignUploadResponseDTO> {
  if (input.sizeBytes > MAX_IMAGE_UPLOAD_BYTES) {
    throw new ApiError(413, 'Ukuran gambar maksimal 2 MB', 'FILE_TOO_LARGE')
  }

  const client = getR2Client()
  const isPublic = PUBLIC_PURPOSES.has(input.purpose)
  const bucket = isPublic ? env.R2_PUBLIC_BUCKET : env.R2_PRIVATE_BUCKET
  if (!bucket) {
    throw new ApiError(503, 'Bucket penyimpanan belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
  }

  const ext = MIME_TO_EXT[input.mimeType] ?? 'jpg'
  const objectKey = `${input.purpose}/${userId}/${randomUUID()}.${ext}`
  const expiresInSeconds = 300

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  })

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: expiresInSeconds })
  const publicUrl =
    isPublic && env.R2_PUBLIC_BASE_URL
      ? `${env.R2_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${objectKey}`
      : null

  return { uploadUrl, objectKey, publicUrl, expiresInSeconds }
}

export async function createSignedPrivateReadUrl(
  objectKey: string,
  expiresInSeconds = 120
): Promise<string> {
  const client = getR2Client()
  if (!env.R2_PRIVATE_BUCKET) {
    throw new ApiError(503, 'Bucket privat belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
  }

  const command = new GetObjectCommand({
    Bucket: env.R2_PRIVATE_BUCKET,
    Key: objectKey,
  })
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds })
}
