import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'
import { SaveAddressBodySchema } from '@/lib/server/profile/profile.dto'
import { listOwnerAddresses, saveOwnerAddress } from '@/lib/server/profile/profile.service'

export async function GET() {
  try {
    const session = await requireSession()
    const addresses = await listOwnerAddresses(session.userId)
    return NextResponse.json(addresses)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession()
    const body = await parseBody(SaveAddressBodySchema, request)
    const updatedProfile = await saveOwnerAddress(session.userId, body)
    return NextResponse.json(updatedProfile, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
