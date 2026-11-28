import { NextResponse } from 'next/server'
import { FarmerIdParamsSchema } from '@/lib/server/farmers/farmers.dto'
import { getServerSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { buildFarmerReviewsSummary } from '@/lib/server/interactions/interactions.dto'
import { listFarmerReviews } from '@/lib/server/interactions/interactions.service'

type RouteContext = { params: Promise<{ farmerId: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { farmerId } = parseParams(FarmerIdParamsSchema, await context.params)
    const session = await getServerSession()
    const reviews = await listFarmerReviews(farmerId, session?.userId)
    return NextResponse.json({
      summary: buildFarmerReviewsSummary(reviews),
      reviews,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
