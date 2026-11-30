import { NextResponse } from 'next/server'
import { AdminPaymentQuerySchema } from '@/lib/server/admin/admin.dto'
import { listAdminPayments } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: Request) {
  try {
    await requirePermission('admin:payments:monitor')
    const query = parseQuery(AdminPaymentQuerySchema, request.url)
    return NextResponse.json(await listAdminPayments(query))
  } catch (error) {
    return handleRouteError(error)
  }
}
