import { NextResponse } from 'next/server'
import { requireRole, requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { enforceRateLimit } from '@/lib/server/http/rate-limit'
import { parseBody, parseQuery } from '@/lib/server/http/validate'
import { CreateOrderBodySchema, OrderListQuerySchema } from '@/lib/server/orders/orders.dto'
import { createAtomicOrder, listOrdersForSession } from '@/lib/server/orders/orders.service'

export async function GET(request: Request) {
  try {
    const session = await requireSession()
    const query = parseQuery(OrderListQuerySchema, request.url)
    const result = await listOrdersForSession(session, query)
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(['buyer'])
    await enforceRateLimit({
      namespace: 'checkout',
      identifier: session.userId,
      limit: 10,
      windowSeconds: 60,
    })

    const body = await parseBody(CreateOrderBodySchema, request)
    const idempotencyKey = request.headers.get('idempotency-key')
    const order = await createAtomicOrder(session, body, idempotencyKey)
    return NextResponse.json(order, { status: 201 })
  } catch (error) {
    return handleRouteError(error)
  }
}
