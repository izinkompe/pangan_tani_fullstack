import { NextResponse } from 'next/server'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'
import { MidtransWebhookPayloadSchema } from '@/lib/server/payments/payments.dto'
import { handleMidtransWebhook } from '@/lib/server/payments/payments.service'

export async function POST(request: Request) {
  try {
    const payload = await parseBody(MidtransWebhookPayloadSchema, request)
    const result = await handleMidtransWebhook(payload)
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error)
  }
}
