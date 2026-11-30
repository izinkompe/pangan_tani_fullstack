import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/errors'
import { env } from '@/lib/env'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { expireOverdueOffersAndOrders } from '@/lib/server/orders/orders-expire.service'

function verifyCronSecret(request: Request): void {
  if (!env.CRON_SECRET) {
    throw new ApiError(503, 'CRON_SECRET belum dikonfigurasi', 'CRON_UNCONFIGURED')
  }

  const header = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${env.CRON_SECRET}`
  const headerBuf = Buffer.from(header)
  const expectedBuf = Buffer.from(expected)

  if (headerBuf.length !== expectedBuf.length || !timingSafeEqual(headerBuf, expectedBuf)) {
    throw new ApiError(401, 'Unauthorized cron request', 'UNAUTHORIZED')
  }
}

export async function POST(request: Request) {
  try {
    verifyCronSecret(request)
    const summary = await expireOverdueOffersAndOrders()
    return NextResponse.json(summary)
  } catch (error) {
    return handleRouteError(error)
  }
}
