import { NextResponse } from 'next/server'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { getCachedExpiringOffers } from '@/lib/server/offers/offers.cached'

export async function GET() {
  try {
    const offers = await getCachedExpiringOffers()
    return NextResponse.json(offers)
  } catch (error) {
    return handleRouteError(error)
  }
}
