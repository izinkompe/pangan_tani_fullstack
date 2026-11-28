import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { enforceRateLimit } from '@/lib/server/http/rate-limit'
import { parseParams } from '@/lib/server/http/validate'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
import { createOrReusePaymentSession } from '@/lib/server/payments/payments.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    await enforceRateLimit({
      namespace: 'payment-session',
      identifier: session.userId,
      limit: 20,
      windowSeconds: 60,
    })

    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const result = await createOrReusePaymentSession(session, id)
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
