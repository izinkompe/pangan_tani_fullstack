import { NextResponse, type NextRequest } from 'next/server'
import { AdminAuditLogQuerySchema } from '@/lib/server/admin/admin.dto'
import { listAdminAuditLogs } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: NextRequest) {
  try {
    await requirePermission('admin:audit:view')
    const query = parseQuery(AdminAuditLogQuerySchema, request.url)
    const result = await listAdminAuditLogs(query)
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
