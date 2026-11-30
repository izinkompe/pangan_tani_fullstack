import { NextResponse } from 'next/server'

import {
  HarvestLotIdParamsSchema,
  SaveHarvestLotBodySchema,
} from '@/lib/server/harvest-lots/harvest-lots.dto'
import {
  deleteFarmerHarvestLot,
  getFarmerHarvestLot,
  updateFarmerHarvestLot,
} from '@/lib/server/harvest-lots/harvest-lots.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const { id } = parseParams(HarvestLotIdParamsSchema, await context.params)
    const lot = await getFarmerHarvestLot(session.userId, id)
    return NextResponse.json(lot)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const { id } = parseParams(HarvestLotIdParamsSchema, await context.params)
    const body = await parseBody(SaveHarvestLotBodySchema, request)
    const updated = await updateFarmerHarvestLot(session.userId, id, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const { id } = parseParams(HarvestLotIdParamsSchema, await context.params)
    await deleteFarmerHarvestLot(session.userId, id)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return handleRouteError(error)
  }
}
