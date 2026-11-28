import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { enforceRateLimit } from '@/lib/server/http/rate-limit'
import { parseBody } from '@/lib/server/http/validate'
import { VerifyPhoneBodySchema } from '@/lib/server/profile/profile.dto'
import { verifyOwnerPhone } from '@/lib/server/profile/profile.service'

export async function POST(request: Request) {
  try {
    const session = await requireSession()
    await enforceRateLimit({
      namespace: 'verify-phone',
      identifier: session.userId,
      limit: 5,
      windowSeconds: 300,
    })

    const body = await parseBody(VerifyPhoneBodySchema, request)
    const updatedProfile = await verifyOwnerPhone(session.userId, body)
    return NextResponse.json(updatedProfile)
  } catch (error) {
    return handleRouteError(error)
  }
}
