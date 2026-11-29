import { NextResponse } from 'next/server'
import { listAdminOffers } from '@/lib/server/admin/admin.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'

export async function GET() {
  try {
    await requirePermission('admin:offers:moderate')
    return NextResponse.json(await listAdminOffers())
  } catch (error) {
    return handleRouteError(error)
  }
}
