import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import { AdjustOfferStockBodySchema, OfferIdParamsSchema } from '@/lib/server/offers/offers.dto'
import { adjustFarmerOfferStock } from '@/lib/server/offers/offers.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const { id } = parseParams(OfferIdParamsSchema, await context.params)
    const body = await parseBody(AdjustOfferStockBodySchema, request)
    const updated = await adjustFarmerOfferStock(session.userId, id, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
