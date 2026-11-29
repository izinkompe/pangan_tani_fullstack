import { NextResponse, type NextRequest } from 'next/server'
import { AdminUsersQuerySchema } from '@/lib/server/admin/admin.dto'
import { listAdminUsers } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: NextRequest) {
  try {
    await requirePermission('admin:users:manage')
    const query = parseQuery(AdminUsersQuerySchema, request.url)

    const users = await listAdminUsers(query)
    return NextResponse.json(users)
  } catch (error) {
    return handleRouteError(error)
  }
}
