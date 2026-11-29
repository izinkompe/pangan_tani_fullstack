import { NextResponse } from 'next/server'
import { SaveFarmerFarmBodySchema } from '@/lib/server/farmers/farmers.dto'
import { createFarmerFarm, listFarmerFarms } from '@/lib/server/farmers/farmers.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'

export async function GET() {
  try {
    const session = await requirePermission('farmer:farms:manage')
    const farms = await listFarmerFarms(session.userId)
    return NextResponse.json(farms)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requirePermission('farmer:farms:manage')
    const body = await parseBody(SaveFarmerFarmBodySchema, request)
    const created = await createFarmerFarm(session.userId, body)
    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
