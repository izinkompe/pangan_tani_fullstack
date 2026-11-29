import { NextResponse } from 'next/server'
import { requirePermission } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
import { markOrderReadyForPickup } from '@/lib/server/orders/orders-fulfillment.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requirePermission('farmer:orders:manage')
    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const order = await markOrderReadyForPickup(session, id)
    return NextResponse.json(order)
  } catch (error) {
    return handleRouteError(error)
  }
}
