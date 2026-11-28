import { NextResponse } from 'next/server'

import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { getFarmerPayoutHistory } from '@/lib/server/reports/farmer-reports.service'

export async function GET() {
  try {
    const session = await requirePermission('farmer:overview')
    const history = await getFarmerPayoutHistory(session.userId)
    return NextResponse.json(history)
  } catch (error) {
    return handleRouteError(error)
  }
}
