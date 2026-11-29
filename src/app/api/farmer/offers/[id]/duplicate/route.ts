import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { OfferIdParamsSchema } from '@/lib/server/offers/offers.dto'
import { duplicateFarmerOffer } from '@/lib/server/offers/offers.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const { id } = parseParams(OfferIdParamsSchema, await context.params)
    const created = await duplicateFarmerOffer(session.userId, id)
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
