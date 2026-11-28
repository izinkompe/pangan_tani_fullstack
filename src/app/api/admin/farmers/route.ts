import { NextResponse } from 'next/server'
import { listAdminFarmers } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'

export async function GET() {
  try {
    await requirePermission('admin:farmers:verify')
    return NextResponse.json(await listAdminFarmers())
  } catch (error) {
    return handleRouteError(error)
  }
}
