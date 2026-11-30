import { NextResponse } from 'next/server'
import { FarmIdParamsSchema, SaveFarmerFarmBodySchema } from '@/lib/server/farmers/farmers.dto'
import { getFarmerFarm, updateFarmerFarm } from '@/lib/server/farmers/farmers.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

type RouteContext = {
  params: Promise<{ farmId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:farms:manage')
    const { farmId } = parseParams(FarmIdParamsSchema, await context.params)
    const farm = await getFarmerFarm(session.userId, farmId)
    return NextResponse.json(farm)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:farms:manage')
    const { farmId } = parseParams(FarmIdParamsSchema, await context.params)
    const body = await parseBody(SaveFarmerFarmBodySchema, request)
    const updated = await updateFarmerFarm(session.userId, farmId, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
