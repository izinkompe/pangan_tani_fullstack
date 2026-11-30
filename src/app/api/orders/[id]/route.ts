import { NextResponse } from 'next/server'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseParams } from '@/lib/server/http/validate'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
import { getOrderForSession } from '@/lib/server/orders/orders.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession()
    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const order = await getOrderForSession(session, id)
    return NextResponse.json(order)
  } catch (error) {
    return handleRouteError(error)
  }
}
