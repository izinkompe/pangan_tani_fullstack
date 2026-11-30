import 'server-only'
import { ApiError } from '@/lib/api/errors'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import { verifyMidtransSignatureWithKey } from './midtrans-helpers'

const MIDTRANS_FETCH_TIMEOUT_MS = 10_000

export interface MidtransStatusResponse {
  statusCode: string
  statusMessage: string
  transactionId?: string
  orderId: string
  grossAmount: string
  currency: string
  paymentType?: string
  transactionTime?: string
  transactionStatus: string
  fraudStatus?: string
  signatureKey?: string
}

export interface CreateMidtransSnapParams {
  providerOrderId: string
  amountIdr: number
  commodityName: string
  quantityKg: number
  customerName?: string | null
  customerPhone?: string | null
  customerEmail?: string | null
  expiresAt: Date
  callbackUrl?: string
}

export interface MidtransSnapSessionResult {
  token: string
  redirectUrl: string | null
  isSimulated: boolean
}

export function isMidtransConfigured(): boolean {
  return Boolean(env.MIDTRANS_SERVER_KEY)
}

function isMidtransProduction(): boolean {
  return Boolean(env.MIDTRANS_IS_PRODUCTION)
}

function getMidtransApiBaseUrl(): string {
  return isMidtransProduction()
    ? 'https://api.midtrans.com/v2'
    : 'https://api.sandbox.midtrans.com/v2'
}

function getMidtransSnapBaseUrl(): string {
  return isMidtransProduction()
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions'
}

function buildAuthHeader(serverKey: string): string {
  return `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`
}

function formatMidtransExpiryStartTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000)
  const year = wib.getUTCFullYear()
  const month = pad(wib.getUTCMonth() + 1)
  const day = pad(wib.getUTCDate())
  const hours = pad(wib.getUTCHours())
  const minutes = pad(wib.getUTCMinutes())
  const seconds = pad(wib.getUTCSeconds())
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} +0700`
}

export function verifyMidtransSignature(input: {
  orderId: string
  statusCode: string
  grossAmount: string
  signatureKey: string
}): boolean {
  return verifyMidtransSignatureWithKey({
    ...input,
    serverKey: env.MIDTRANS_SERVER_KEY,
    isProduction: env.NODE_ENV === 'production',
  })
}

export async function createMidtransSnapTransaction(
  params: CreateMidtransSnapParams
): Promise<MidtransSnapSessionResult> {
  const serverKey = env.MIDTRANS_SERVER_KEY
  if (!serverKey) {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(
        503,
        'Gateway pembayaran Midtrans belum dikonfigurasi',
        'PAYMENT_GATEWAY_UNCONFIGURED'
      )
    }
    return {
      token: `sim-snap-${params.providerOrderId}`,
      redirectUrl: null,
      isSimulated: true,
    }
  }

  const now = new Date()
  const remainingMinutes = Math.max(
    1,
    Math.min(60, Math.ceil((params.expiresAt.getTime() - now.getTime()) / 60_000))
  )

  const payload: Record<string, unknown> = {
    transaction_details: {
      order_id: params.providerOrderId,
      gross_amount: Math.round(params.amountIdr),
    },
    item_details: [
      {
        id: params.providerOrderId.slice(0, 48),
        price: Math.round(params.amountIdr),
        quantity: 1,
        name: `${params.commodityName} (${params.quantityKg.toFixed(3)} kg)`.slice(0, 50),
      },
    ],
    customer_details: {
      first_name: (params.customerName || 'Pembeli PanganTani').slice(0, 64),
      email: params.customerEmail || undefined,
      phone: params.customerPhone || undefined,
    },
    expiry: {
      start_time: formatMidtransExpiryStartTime(now),
      unit: 'minutes',
      duration: remainingMinutes,
    },
  }

  if (params.callbackUrl) {
    payload.callbacks = {
      finish: params.callbackUrl,
    }
  }

  const res = await fetch(getMidtransSnapBaseUrl(), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: buildAuthHeader(serverKey),
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
    signal: AbortSignal.timeout(MIDTRANS_FETCH_TIMEOUT_MS),
  })

  if (!res.ok) {
    const errorText = await res.text()
    throw new Error(`Midtrans Snap API error (${res.status}): ${errorText}`)
  }

  const data = (await res.json()) as { token?: string; redirect_url?: string }
  if (!data.token) {
    throw new Error('Midtrans Snap API did not return a token')
  }

  return {
    token: data.token,
    redirectUrl: data.redirect_url ?? null,
    isSimulated: false,
  }
}

export async function fetchMidtransOrderStatus(
  orderId: string
): Promise<MidtransStatusResponse | null> {
  const serverKey = env.MIDTRANS_SERVER_KEY
  if (!serverKey) {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(
        503,
        'Gateway pembayaran Midtrans belum dikonfigurasi',
        'PAYMENT_GATEWAY_UNCONFIGURED'
      )
    }
    return {
      statusCode: '200',
      statusMessage: 'Midtrans sandbox simulated response (server key not configured)',
      orderId,
      grossAmount: '0',
      currency: 'IDR',
      transactionStatus: 'pending',
      fraudStatus: 'accept',
      paymentType: 'qris',
    }
  }

  const url = `${getMidtransApiBaseUrl()}/${encodeURIComponent(orderId)}/status`

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: buildAuthHeader(serverKey),
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(MIDTRANS_FETCH_TIMEOUT_MS),
    })

    if (!res.ok) {
      if (res.status === 404) return null
      const errorText = await res.text()
      throw new Error(`Midtrans API error (${res.status}): ${errorText}`)
    }

    const data = await res.json()
    if (data.status_code === '404' || !data.transaction_status) {
      return null
    }

    return {
      statusCode: data.status_code ?? '200',
      statusMessage: data.status_message ?? '',
      transactionId: data.transaction_id,
      orderId: data.order_id ?? orderId,
      grossAmount: data.gross_amount ?? '0',
      currency: data.currency ?? 'IDR',
      paymentType: data.payment_type,
      transactionTime: data.transaction_time,
      transactionStatus: data.transaction_status,
      fraudStatus: data.fraud_status,
      signatureKey: data.signature_key,
    }
  } catch (err) {
    if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
      return {
        statusCode: '200',
        statusMessage: `Simulated status for ${orderId} due to network/sandbox limitation`,
        orderId,
        grossAmount: '0',
        currency: 'IDR',
        transactionStatus: 'pending',
        fraudStatus: 'accept',
        paymentType: 'qris',
      }
    }
    throw err
  }
}

export async function cancelOrExpireMidtransTransaction(providerOrderId: string): Promise<boolean> {
  const serverKey = env.MIDTRANS_SERVER_KEY
  if (!serverKey) {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(
        503,
        'Gateway pembayaran Midtrans belum dikonfigurasi',
        'PAYMENT_GATEWAY_UNCONFIGURED'
      )
    }
    return true
  }

  const cancelUrl = `${getMidtransApiBaseUrl()}/${encodeURIComponent(providerOrderId)}/cancel`
  const expireUrl = `${getMidtransApiBaseUrl()}/${encodeURIComponent(providerOrderId)}/expire`

  for (const url of [cancelUrl, expireUrl]) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: buildAuthHeader(serverKey),
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(MIDTRANS_FETCH_TIMEOUT_MS),
      })
      if (res.ok || res.status === 404 || res.status === 412) {
        return true
      }
    } catch (error) {
      logger.warn(
        {
          event: 'midtrans_cancel_failed',
          providerOrderId,
          url,
          err: error instanceof Error ? error.message : 'unknown_error',
        },
        'Gagal membatalkan transaksi Midtrans'
      )
      continue
    }
  }

  return false
}
