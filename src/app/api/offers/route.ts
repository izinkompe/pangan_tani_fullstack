import { NextResponse } from 'next/server'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'
import { getCachedPublicOffers } from '@/lib/server/offers/offers.cached'
import { OfferListQuerySchema } from '@/lib/server/offers/offers.dto'

export async function GET(request: Request) {
  try {
    const query = parseQuery(OfferListQuerySchema, request.url)
    const offers = await getCachedPublicOffers(query)
    return NextResponse.json(offers)
  } catch (error) {
    return handleRouteError(error)
  }
}
