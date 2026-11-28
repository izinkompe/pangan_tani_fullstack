import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { OfferIdParamSchema } from '@/lib/server/interactions/interactions.dto'
import { toggleFavoriteOffer } from '@/lib/server/interactions/interactions.service'

type RouteContext = { params: Promise<{ offerId: string }> }

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { offerId } = parseParams(OfferIdParamSchema, await context.params)
    return NextResponse.json(await toggleFavoriteOffer(session.userId, offerId))
  } catch (error) {
    return handleRouteError(error)
  }
}
