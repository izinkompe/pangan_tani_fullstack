import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import {
  OrderIdParamsSchema,
  RespondScheduleProposalBodySchema,
} from '@/lib/server/orders/orders.dto'
import { respondToScheduleProposal } from '@/lib/server/orders/orders-schedule.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const body = await parseBody(RespondScheduleProposalBodySchema, request)
    const order = await respondToScheduleProposal(session, id, body)
    return NextResponse.json(order)
  } catch (error) {
    return handleRouteError(error)
  }
}
