import { NextResponse } from 'next/server'
import { ToggleFeaturedOfferBodySchema } from '@/lib/server/farmers/farmers.dto'
import { toggleFarmerFeaturedOffer } from '@/lib/server/farmers/farmers.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'

export async function PATCH(request: Request) {
  try {
    const session = await requirePermission('farmer:store:manage')
    const body = await parseBody(ToggleFeaturedOfferBodySchema, request)
    const updated = await toggleFarmerFeaturedOffer(session.userId, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
