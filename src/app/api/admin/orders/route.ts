import { NextResponse } from 'next/server'
import { AdminOrderQuerySchema } from '@/lib/server/admin/admin.dto'
import { listAdminOrders } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: Request) {
  try {
    await requirePermission('admin:orders:view')
    const query = parseQuery(AdminOrderQuerySchema, request.url)
    return NextResponse.json(await listAdminOrders(query))
  } catch (error) {
    return handleRouteError(error)
  }
}
