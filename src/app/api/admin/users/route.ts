import { NextResponse, type NextRequest } from 'next/server'
import { listAdminUsers } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'

export async function GET(request: NextRequest) {
  try {
    await requirePermission('admin:users:manage')
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role') || undefined
    const query = searchParams.get('query') || undefined

    const users = await listAdminUsers({ role, query })
    return NextResponse.json(users)
  } catch (error) {
    return handleRouteError(error)
  }
}
