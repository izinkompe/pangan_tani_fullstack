import { NextResponse } from 'next/server'
import {
  ComplaintIdParamsSchema,
  ReplyComplaintBodySchema,
} from '@/lib/server/complaints/complaints.dto'
import { replyToComplaint } from '@/lib/server/complaints/complaints.service'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:orders:manage')
    const { id } = parseParams(ComplaintIdParamsSchema, await context.params)
    const body = await parseBody(ReplyComplaintBodySchema, request)
    return NextResponse.json(await replyToComplaint(session.userId, 'farmer', id, body), {
      status: 201,
    })
  } catch (error) {
    return handleRouteError(error)
  }
}
