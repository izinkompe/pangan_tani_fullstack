import { NextResponse } from 'next/server'
import { FarmerIdParamsSchema } from '@/lib/server/farmers/farmers.dto'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { toggleFollowFarmer } from '@/lib/server/interactions/interactions.service'

type RouteContext = { params: Promise<{ farmerId: string }> }

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { farmerId } = parseParams(FarmerIdParamsSchema, await context.params)
    return NextResponse.json(await toggleFollowFarmer(session.userId, farmerId))
  } catch (error) {
    return handleRouteError(error)
  }
}
