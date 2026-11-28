import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import { OfferIdParamsSchema, SaveFarmerOfferBodySchema } from '@/lib/server/offers/offers.dto'
import { getFarmerOffer, updateFarmerOffer } from '@/lib/server/offers/offers.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const { id } = parseParams(OfferIdParamsSchema, await context.params)
    const offer = await getFarmerOffer(session.userId, id)
    return NextResponse.json(offer)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const { id } = parseParams(OfferIdParamsSchema, await context.params)
    const body = await parseBody(SaveFarmerOfferBodySchema, request)
    const updated = await updateFarmerOffer(session, id, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
