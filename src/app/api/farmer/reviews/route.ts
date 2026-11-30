import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { listFarmerReviews } from '@/lib/server/interactions/interactions.service'

export async function GET() {
  try {
    const session = await requirePermission('farmer:store:manage')
    return NextResponse.json(await listFarmerReviews(session.userId))
  } catch (error) {
    return handleRouteError(error)
  }
}
