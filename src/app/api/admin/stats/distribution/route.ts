import { NextResponse } from 'next/server'
import { AdminStatsQuerySchema } from '@/lib/server/admin/admin.dto'
import { getAdminDistributionStats } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: Request) {
  try {
    await requirePermission('admin:stats:view')
    const query = parseQuery(AdminStatsQuerySchema, request.url)
    return NextResponse.json(await getAdminDistributionStats(query))
  } catch (error) {
    return handleRouteError(error)
  }
}
