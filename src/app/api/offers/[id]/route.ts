import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { getCachedPublicOfferById } from '@/lib/server/offers/offers.cached'
import { OfferIdParamsSchema } from '@/lib/server/offers/offers.dto'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = parseParams(OfferIdParamsSchema, await context.params)
    const offer = await getCachedPublicOfferById(id)
    if (!offer) {
      throw new ApiError(404, 'Penawaran tidak ditemukan', 'NOT_FOUND')
    }
    return NextResponse.json(offer)
  } catch (error) {
    return handleRouteError(error)
  }
}
