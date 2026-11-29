import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import { AddressIdParamsSchema, SaveAddressBodySchema } from '@/lib/server/profile/profile.dto'
import { deleteOwnerAddress, saveOwnerAddress } from '@/lib/server/profile/profile.service'

type RouteContext = {
  params: Promise<{ addressId: string }>
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requireSession()
    const { addressId } = parseParams(AddressIdParamsSchema, await context.params)
    const body = await parseBody(SaveAddressBodySchema, request)
    const updatedProfile = await saveOwnerAddress(session.userId, body, addressId)
    return NextResponse.json(updatedProfile)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession()
    const { addressId } = parseParams(AddressIdParamsSchema, await context.params)
    const updatedProfile = await deleteOwnerAddress(session.userId, addressId)
    return NextResponse.json(updatedProfile)
  } catch (error) {
    return handleRouteError(error)
  }
}
