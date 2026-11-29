import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'
import { UpdateProfileBodySchema } from '@/lib/server/profile/profile.dto'
import { getOwnerProfile, updateOwnerProfile } from '@/lib/server/profile/profile.service'

export async function GET() {
  try {
    const session = await requireSession()
    const profile = await getOwnerProfile(session.userId)
    return NextResponse.json(profile)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireSession()
    const body = await parseBody(UpdateProfileBodySchema, request)
    const updated = await updateOwnerProfile(session.userId, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
