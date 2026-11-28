import { NextResponse } from 'next/server'

import { PatchFarmerVerificationBodySchema } from '@/lib/server/farmers/farmer-verification.dto'
import {
  getFarmerVerificationDetail,
  reviseFarmerVerification,
} from '@/lib/server/farmers/farmer-verification.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'

export async function GET() {
  try {
    const session = await requirePermission('farmer:overview')
    const detail = await getFarmerVerificationDetail(session.userId)
    return NextResponse.json(detail)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requirePermission('farmer:overview')
    const body = await parseBody(PatchFarmerVerificationBodySchema, request)
    const updated = await reviseFarmerVerification(session.userId, body)
    return NextResponse.json(updated)
  } catch (error) {
    return handleRouteError(error)
  }
}
