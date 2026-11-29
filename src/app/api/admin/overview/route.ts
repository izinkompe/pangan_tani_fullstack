import { NextResponse } from 'next/server'
import { getAdminOverview } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'

export async function GET() {
  try {
    await requirePermission('admin:overview')
    return NextResponse.json(await getAdminOverview())
  } catch (error) {
    return handleRouteError(error)
  }
}
