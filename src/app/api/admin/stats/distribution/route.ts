import { NextResponse } from 'next/server'
import { getAdminDistributionStats } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'

export async function GET() {
  try {
    await requirePermission('admin:stats:view')
    return NextResponse.json(await getAdminDistributionStats())
  } catch (error) {
    return handleRouteError(error)
  }
}
