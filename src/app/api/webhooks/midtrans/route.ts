import { NextResponse } from 'next/server'
import { createRequestLogger, getRequestId } from '@/lib/logger'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { parseBody } from '@/lib/server/http/validate'
import { MidtransWebhookPayloadSchema } from '@/lib/server/payments/payments.dto'
import { handleMidtransWebhook } from '@/lib/server/payments/payments.service'

export async function POST(request: Request) {
  const requestId = getRequestId(request)
  const log = createRequestLogger(requestId)
  try {
    const payload = await parseBody(MidtransWebhookPayloadSchema, request)
    log.info(
      {
        event: 'midtrans_webhook_received',
        providerOrderId: payload.order_id,
        transactionStatus: payload.transaction_status,
        statusCode: payload.status_code,
      },
      'Webhook Midtrans diterima'
    )
    const result = await handleMidtransWebhook(payload)
    log.info(
      {
        event: 'midtrans_webhook_processed',
        providerOrderId: result.providerOrderId,
        status: result.status,
      },
      'Webhook Midtrans selesai diproses'
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleRouteError(error, requestId)
  }
}
