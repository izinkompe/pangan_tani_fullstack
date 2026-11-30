import { NextResponse } from 'next/server'
import { getRequestId } from '@/lib/logger'
import { requireSession } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { enforceRateLimit } from '@/lib/server/http/rate-limit'
import { parseParams } from '@/lib/server/http/validate'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
import { syncOrderPaymentStatus } from '@/lib/server/payments/payments.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  const requestId = getRequestId(request)
  try {
    const session = await requireSession()
    await enforceRateLimit({
      namespace: 'payment-sync',
      identifier: session.userId,
      limit: 30,
      windowSeconds: 60,
    })

    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const result = await syncOrderPaymentStatus(session, id)
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error, requestId)
  }
}
