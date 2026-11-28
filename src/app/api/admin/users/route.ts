import { NextResponse } from 'next/server'
import { listAdminUsers } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'

export async function GET() {
  try {
    await requirePermission('admin:users:manage')
    return NextResponse.json(await listAdminUsers())
  } catch (error) {
    return handleRouteError(error)
  }
}
