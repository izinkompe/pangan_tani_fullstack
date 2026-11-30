import { NextResponse } from 'next/server'

import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'
import { DistributionReportQuerySchema } from '@/lib/server/reports/farmer-reports.dto'
import { getFarmerDistributionReport } from '@/lib/server/reports/farmer-reports.service'

export async function GET(request: Request) {
  try {
    const session = await requirePermission('farmer:overview')
    const query = parseQuery(DistributionReportQuerySchema, request.url)
    const report = await getFarmerDistributionReport(session.userId, query)
    return NextResponse.json(report)
  } catch (error) {
    return handleRouteError(error)
  }
}
