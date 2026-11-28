import { NextResponse } from 'next/server'
import { FarmerIdParamsSchema } from '@/lib/server/farmers/farmers.dto'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { listFarmerReviews } from '@/lib/server/interactions/interactions.service'

type RouteContext = { params: Promise<{ farmerId: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { farmerId } = parseParams(FarmerIdParamsSchema, await context.params)
    const reviews = await listFarmerReviews(farmerId)
    return NextResponse.json({ reviews })
  } catch (error) {
    return handleRouteError(error)
  }
}
