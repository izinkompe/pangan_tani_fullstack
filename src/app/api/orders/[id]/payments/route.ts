import { NextResponse } from 'next/server'
import { requireRole } from '@/lib/server/http/auth-guard'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody, parseParams } from '@/lib/server/http/validate'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
import { SubmitPaymentProofBodySchema } from '@/lib/server/payments/payments.dto'
import { submitPaymentProofForOrder } from '@/lib/server/payments/payments.service'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(['buyer'])
    const { id } = parseParams(OrderIdParamsSchema, await context.params)
    const body = await parseBody(SubmitPaymentProofBodySchema, request)
    const order = await submitPaymentProofForOrder(session, id, body)
    return NextResponse.json(order)
  } catch (error) {
    return handleRouteError(error)
  }
}
