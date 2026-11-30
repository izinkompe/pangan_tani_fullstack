import { NextResponse } from 'next/server'
import { AdminExportStatsQuerySchema } from '@/lib/server/admin/admin.dto'
import { exportAdminStats } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: Request) {
  try {
    const session = await requirePermission('admin:stats:view')
    const query = parseQuery(AdminExportStatsQuerySchema, request.url)
    const result = await exportAdminStats(session.userId, query)

    if ('csv' in result) {
      return new Response(result.csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${result.filename}"`,
        },
      })
    }

    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
