import { NextResponse } from 'next/server'
import {
  AdminFarmerIdParamsSchema,
  VerifyAdminFarmerBodySchema,
} from '@/lib/server/admin/admin.dto'
import { verifyAdminFarmer } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ farmerId: string }> }

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('admin:farmers:verify')
    const { farmerId } = parseParams(AdminFarmerIdParamsSchema, await context.params)
    const body = await parseBody(VerifyAdminFarmerBodySchema, request)
    return NextResponse.json(await verifyAdminFarmer(session.userId, farmerId, body))
  } catch (error) {
    return handleRouteError(error)
  }
}
