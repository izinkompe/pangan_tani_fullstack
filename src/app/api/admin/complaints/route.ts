import { NextResponse } from 'next/server'
import { AdminComplaintQuerySchema } from '@/lib/server/admin/admin.dto'
import { listAdminComplaints } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: Request) {
  try {
    await requirePermission('admin:complaints:resolve')
    const query = parseQuery(AdminComplaintQuerySchema, request.url)
    return NextResponse.json(await listAdminComplaints(query))
  } catch (error) {
    return handleRouteError(error)
  }
}
