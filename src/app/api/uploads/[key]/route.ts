import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { createSignedPrivateReadUrl } from '@/lib/server/storage/r2'
import { UploadKeyParamsSchema } from '@/lib/server/storage/uploads.dto'

type RouteContext = {
  params: Promise<{ key: string }>
}

function canReadPrivateKey(userId: string, role: string, decodedKey: string): boolean {
  if (role === 'admin') return true
  const segments = decodedKey.split('/')
  return segments.length >= 3 && segments[1] === userId
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession()
    const { key } = parseParams(UploadKeyParamsSchema, await context.params)
    const decodedKey = decodeURIComponent(key)

    if (decodedKey.includes('..') || !canReadPrivateKey(session.userId, session.role, decodedKey)) {
      throw new ApiError(403, 'Anda tidak memiliki akses ke berkas ini', 'FORBIDDEN')
    }

    const signedUrl = await createSignedPrivateReadUrl(decodedKey, 120)
    return NextResponse.json({ signedUrl, expiresInSeconds: 120 })
  } catch (error) {
    return handleRouteError(error)
  }
}
