import { NextResponse } from 'next/server'
import { AdminOrderIdParamsSchema } from '@/lib/server/admin/admin.dto'
import { getAdminOrderDetail } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ orderId: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    await requirePermission('admin:orders:view')
    const { orderId } = parseParams(AdminOrderIdParamsSchema, await context.params)
    return NextResponse.json(await getAdminOrderDetail(orderId))
  } catch (error) {
    return handleRouteError(error)
  }
}
