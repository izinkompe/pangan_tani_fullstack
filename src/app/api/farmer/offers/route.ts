import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'
import { SaveFarmerOfferBodySchema } from '@/lib/server/offers/offers.dto'
import { createFarmerOffer, listFarmerOffers } from '@/lib/server/offers/offers.service'

export async function GET() {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const offers = await listFarmerOffers(session.userId)
    return NextResponse.json(offers)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const body = await parseBody(SaveFarmerOfferBodySchema, request)
    const created = await createFarmerOffer(session, body)
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
