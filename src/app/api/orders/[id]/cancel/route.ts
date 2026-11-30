import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
import { cancelBuyerOrder } from '@/lib/server/orders/orders.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const order = await cancelBuyerOrder(session, id)
    return NextResponse.json(order)
  } catch (error) {
    return handleRouteError(error)
  }
}
