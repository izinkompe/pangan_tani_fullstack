import { NextResponse } from 'next/server'

import { SaveHarvestLotBodySchema } from '@/lib/server/harvest-lots/harvest-lots.dto'
import {
  createFarmerHarvestLot,
  listFarmerHarvestLots,
} from '@/lib/server/harvest-lots/harvest-lots.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'

export async function GET() {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const lots = await listFarmerHarvestLots(session.userId)
    return NextResponse.json(lots)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requirePermission('farmer:offers:manage')
    const body = await parseBody(SaveHarvestLotBodySchema, request)
    const created = await createFarmerHarvestLot(session.userId, body)
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
