import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import {
  createSignedReadUrl,
  getMimeTypeFromKey,
  isPublicUploadPurpose,
  isR2Configured,
  readLocalUpload,
  verifyLocalUploadToken,
  writeLocalUpload,
} from '@/lib/server/storage/r2'
import { UploadKeyParamsSchema } from '@/lib/server/storage/uploads.dto'
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  validateImageMagicBytes,
} from '@/lib/validation/file-upload'

type RouteContext = {
  params: Promise<{ key: string }>
}

function canReadPrivateKey(userId: string, role: string, decodedKey: string): boolean {
  if (role === 'admin') return true
  const segments = decodedKey.split('/')
  return segments.length >= 3 && segments[1] === userId
}

function wantsJsonResponse(request: Request): boolean {
  const url = new URL(request.url)
  if (url.searchParams.get('format') === 'json') return true
  const accept = request.headers.get('accept') ?? ''
  return accept.includes('application/json') && !accept.includes('image/')
}

function decodeUploadKey(rawKey: string): string {
  try {
    const decoded = decodeURIComponent(rawKey)
    if (decoded.includes('..') || decoded.includes('\\') || decoded.includes('\0')) {
      throw new ApiError(400, 'Jalur berkas tidak valid', 'INVALID_OBJECT_KEY')
    }
    return decoded
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(400, 'Jalur berkas tidak valid', 'INVALID_OBJECT_KEY')
  }
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { key } = parseParams(UploadKeyParamsSchema, await context.params)
    const decodedKey = decodeUploadKey(key)

    const isPublic = isPublicUploadPurpose(decodedKey)
    if (!isPublic || wantsJsonResponse(request)) {
      const session = await requireSession()
      if (!isPublic && !canReadPrivateKey(session.userId, session.role, decodedKey)) {
        throw new ApiError(403, 'Anda tidak memiliki akses ke berkas ini', 'FORBIDDEN')
      }
    }

    if (wantsJsonResponse(request)) {
      const signedUrl = await createSignedReadUrl(decodedKey, isPublic, 120)
      return NextResponse.json({ signedUrl, expiresInSeconds: 120 })
    }

    if (isR2Configured()) {
      const signedUrl = await createSignedReadUrl(decodedKey, isPublic, 120)
      const response = NextResponse.redirect(signedUrl, 302)
      response.headers.set('Cache-Control', isPublic ? 'public, max-age=60' : 'private, no-store')
      return response
    }

    const bytes = await readLocalUpload(decodedKey)
    if (!bytes) {
      throw new ApiError(404, 'Berkas gambar tidak ditemukan', 'NOT_FOUND')
    }

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': getMimeTypeFromKey(decodedKey),
        'Cache-Control': isPublic ? 'public, max-age=3600' : 'private, max-age=60',
      },
    })
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    if (isR2Configured()) {
      throw new ApiError(405, 'Metode tidak diizinkan saat R2 aktif', 'METHOD_NOT_ALLOWED')
    }

    const { key } = parseParams(UploadKeyParamsSchema, await context.params)
    const decodedKey = decodeUploadKey(key)

    const url = new URL(request.url)
    const token = url.searchParams.get('token') ?? ''
    const expiresRaw = Number(url.searchParams.get('expires') ?? '0')
    const contentType = request.headers.get('content-type')?.split(';')[0]?.trim() ?? ''

    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(contentType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
    ) {
      throw new ApiError(400, 'Format gambar harus JPG, PNG, atau WebP', 'INVALID_MIME_TYPE')
    }

    if (!verifyLocalUploadToken(token, decodedKey, contentType, expiresRaw)) {
      throw new ApiError(403, 'Token unggahan tidak valid atau kedaluwarsa', 'FORBIDDEN')
    }

    const buffer = Buffer.from(await request.arrayBuffer())
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
      throw new ApiError(413, 'Ukuran gambar tidak valid atau melebihi 2 MB', 'FILE_TOO_LARGE')
    }

    const headerBytes = new Uint8Array(buffer.subarray(0, 12))
    if (!validateImageMagicBytes(headerBytes, contentType)) {
      throw new ApiError(400, 'Isi berkas gambar tidak sesuai dengan format', 'INVALID_FILE_BODY')
    }

    await writeLocalUpload(decodedKey, buffer)
    return NextResponse.json({ ok: true, objectKey: decodedKey }, { status: 200 })
  } catch (error) {
    return handleRouteError(error)
  }
}
