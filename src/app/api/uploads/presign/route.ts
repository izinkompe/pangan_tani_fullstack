import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { enforceRateLimit } from '@/lib/server/http/rate-limit'
import { parseBody } from '@/lib/server/http/validate'
import { createPresignedUpload } from '@/lib/server/storage/r2'
import { PresignUploadBodySchema } from '@/lib/server/storage/uploads.dto'

export async function POST(request: Request) {
  try {
    const session = await requireSession()
    await enforceRateLimit({
      namespace: 'upload-presign',
      identifier: session.userId,
      limit: 20,
      windowSeconds: 300,
    })

    const body = await parseBody(PresignUploadBodySchema, request)
    const result = await createPresignedUpload(session.userId, body)
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
