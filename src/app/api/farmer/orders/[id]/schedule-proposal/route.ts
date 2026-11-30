import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import {
  FarmerProposeScheduleBodySchema,
  OrderIdParamsSchema,
} from '@/lib/server/orders/orders.dto'
import { proposeOrderSchedule } from '@/lib/server/orders/orders-schedule.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:orders:manage')
    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const body = await parseBody(FarmerProposeScheduleBodySchema, request)
    const order = await proposeOrderSchedule(session, id, body)
    return NextResponse.json(order)
  } catch (error) {
    return handleRouteError(error)
  }
}
