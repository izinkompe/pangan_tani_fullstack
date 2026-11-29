import { NextResponse } from 'next/server'
import { UpdateFarmerStoreBodySchema } from '@/lib/server/farmers/farmers.dto'
import {
  getFarmerStoreSettings,
  updateFarmerStoreSettings,
} from '@/lib/server/farmers/farmers.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'

export async function GET() {
  try {
    const session = await requirePermission('farmer:store:manage')
    const store = await getFarmerStoreSettings(session.userId)
    return NextResponse.json(store)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requirePermission('farmer:store:manage')
    const body = await parseBody(UpdateFarmerStoreBodySchema, request)
    const updated = await updateFarmerStoreSettings(session.userId, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
