import 'server-only'
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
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

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), '.uploads')

let cachedS3: S3Client | null = null

function isPlaceholder(value?: string): boolean {
  if (!value) return true
  const normalized = value.trim().toLowerCase()
  return (
    normalized.startsWith('your-') ||
    normalized.startsWith('your_') ||
    normalized.startsWith('replace-with-') ||
    normalized.includes('example.com')
  )
}

export function isR2Configured(): boolean {
  if (
    !env.CLOUDFLARE_ACCOUNT_ID ||
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !env.R2_PUBLIC_BUCKET ||
    !env.R2_PRIVATE_BUCKET
  ) {
    return false
  }
  if (!/^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID)) {
    return false
  }
  if (
    isPlaceholder(env.R2_ACCESS_KEY_ID) ||
    isPlaceholder(env.R2_SECRET_ACCESS_KEY) ||
    isPlaceholder(env.R2_PUBLIC_BUCKET) ||
    isPlaceholder(env.R2_PRIVATE_BUCKET)
  ) {
    return false
  }
  return true
}

export function isPublicUploadPurpose(objectKey: string): boolean {
  const firstSegment = objectKey.split('/')[0] as UploadPurpose
  return PUBLIC_PURPOSES.has(firstSegment)
}

export function getMimeTypeFromKey(objectKey: string): string {
  const ext = path.extname(objectKey).slice(1).toLowerCase()
  return EXT_TO_MIME[ext] ?? 'application/octet-stream'
}

function getLocalSigningSecret(): string {
  return env.AUTH_SECRET ?? env.NEON_AUTH_COOKIE_SECRET ?? 'pangantani-local-dev-upload'
}

function signLocalUpload(objectKey: string, mimeType: string, expiresAtMs: number): string {
  return createHmac('sha256', getLocalSigningSecret())
    .update(`${objectKey}:${mimeType}:${expiresAtMs}`)
    .digest('hex')
}

export function verifyLocalUploadToken(
  token: string,
  objectKey: string,
  mimeType: string,
  expiresAtMs: number
): boolean {
  if (!Number.isFinite(expiresAtMs) || Date.now() > expiresAtMs) {
    return false
  }
  const expected = signLocalUpload(objectKey, mimeType, expiresAtMs)
  const expectedBuf = Buffer.from(expected, 'utf8')
  const actualBuf = Buffer.from(token, 'utf8')
  if (expectedBuf.length !== actualBuf.length) {
    return false
  }
  return timingSafeEqual(expectedBuf, actualBuf)
}

function resolveLocalPath(objectKey: string): string {
  const cleaned = objectKey.replace(/^\/+/, '')
  const resolved = path.resolve(LOCAL_UPLOADS_DIR, cleaned)
  if (!resolved.startsWith(`${LOCAL_UPLOADS_DIR}${path.sep}`)) {
    throw new ApiError(400, 'Jalur berkas tidak valid', 'INVALID_OBJECT_KEY')
  }
  return resolved
}

export async function writeLocalUpload(objectKey: string, data: Buffer): Promise<void> {
  if (env.NODE_ENV === 'production') {
    throw new ApiError(503, 'Penyimpanan media R2 belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
  }
  const filePath = resolveLocalPath(objectKey)
  await mkdir(path.dirname(filePath), { recursive: true })
  await writeFile(filePath, data)
}

export async function readLocalUpload(objectKey: string): Promise<Buffer | null> {
  if (env.NODE_ENV === 'production') {
    return null
  }
  try {
    const filePath = resolveLocalPath(objectKey)
    return await readFile(filePath)
  } catch {
    return null
  }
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

  const isPublic = PUBLIC_PURPOSES.has(input.purpose)
  const ext = MIME_TO_EXT[input.mimeType] ?? 'jpg'
  const objectKey = `${input.purpose}/${userId}/${randomUUID()}.${ext}`
  const expiresInSeconds = 300

  if (!isR2Configured()) {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(503, 'Penyimpanan media R2 belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
    }
    const expiresAtMs = Date.now() + expiresInSeconds * 1000
    const token = signLocalUpload(objectKey, input.mimeType, expiresAtMs)
    const appBase = env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')
    const uploadUrl = `${appBase}/api/uploads/${encodeURIComponent(objectKey)}?token=${encodeURIComponent(token)}&expires=${expiresAtMs}`
    return { uploadUrl, objectKey, publicUrl: null, expiresInSeconds }
  }

  const client = getR2Client()
  const bucket = isPublic ? env.R2_PUBLIC_BUCKET : env.R2_PRIVATE_BUCKET
  if (!bucket) {
    throw new ApiError(503, 'Bucket penyimpanan belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
  }

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  })

  const uploadUrl = await getSignedUrl(client, command, { expiresIn: expiresInSeconds })
  const publicUrl =
    isPublic && env.R2_PUBLIC_BASE_URL && !isPlaceholder(env.R2_PUBLIC_BASE_URL)
      ? `${env.R2_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${objectKey}`
      : null

  return { uploadUrl, objectKey, publicUrl, expiresInSeconds }
}

export async function createSignedReadUrl(
  objectKey: string,
  isPublic: boolean,
  expiresInSeconds = 120
): Promise<string> {
  if (!isR2Configured()) {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(503, 'Penyimpanan media R2 belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
    }
    return `/api/uploads/${encodeURIComponent(objectKey)}`
  }

  if (isPublic && env.R2_PUBLIC_BASE_URL && !isPlaceholder(env.R2_PUBLIC_BASE_URL)) {
    return `${env.R2_PUBLIC_BASE_URL.replace(/\/+$/, '')}/${objectKey}`
  }

  const client = getR2Client()
  const bucket = isPublic ? env.R2_PUBLIC_BUCKET : env.R2_PRIVATE_BUCKET
  if (!bucket) {
    throw new ApiError(503, 'Bucket penyimpanan belum dikonfigurasi', 'STORAGE_UNCONFIGURED')
  }

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
  })
  return getSignedUrl(client, command, { expiresIn: expiresInSeconds })
}

export async function createSignedPrivateReadUrl(
  objectKey: string,
  expiresInSeconds = 120
): Promise<string> {
  return createSignedReadUrl(objectKey, false, expiresInSeconds)
}
