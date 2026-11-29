import { NextResponse } from 'next/server'
import { AdminFarmerIdParamsSchema } from '@/lib/server/admin/admin.dto'
import { getAdminFarmerDocuments } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ farmerId: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('admin:farmers:verify')
    const { farmerId } = parseParams(AdminFarmerIdParamsSchema, await context.params)
    return NextResponse.json(await getAdminFarmerDocuments(session.userId, farmerId))
  } catch (error) {
    return handleRouteError(error)
  }
}
