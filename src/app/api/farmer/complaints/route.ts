import { NextResponse } from 'next/server'
import { ComplaintListQuerySchema } from '@/lib/server/complaints/complaints.dto'
import { listComplaintsForActor } from '@/lib/server/complaints/complaints.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseQuery } from '@/lib/server/http/validate'

export async function GET(request: Request) {
  try {
    const session = await requirePermission('farmer:orders:manage')
    const query = parseQuery(ComplaintListQuerySchema, request.url)
    return NextResponse.json(await listComplaintsForActor(session.userId, 'farmer', query))
  } catch (error) {
    return handleRouteError(error)
  }
}
