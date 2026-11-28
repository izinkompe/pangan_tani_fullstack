import { NextResponse } from 'next/server'
import {
  ComplaintListQuerySchema,
  CreateComplaintBodySchema,
} from '@/lib/server/complaints/complaints.dto'
import {
  createBuyerComplaint,
  listComplaintsForActor,
} from '@/lib/server/complaints/complaints.service'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseQuery } from '@/lib/server/http/validate'

export async function GET(request: Request) {
  try {
    const session = await requireRole(['buyer'])
    const query = parseQuery(ComplaintListQuerySchema, request.url)
    return NextResponse.json(await listComplaintsForActor(session.userId, 'buyer', query))
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(['buyer'])
    const body = await parseBody(CreateComplaintBodySchema, request)
    return NextResponse.json(await createBuyerComplaint(session.userId, body), { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
