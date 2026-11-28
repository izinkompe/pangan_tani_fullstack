import { createHash, timingSafeEqual } from 'node:crypto'
import type { PaymentAttemptStatusDTO } from './payments.dto'

export function mapMidtransStatusToAttemptStatus(
  transactionStatus?: string | null,
  fraudStatus?: string | null
): PaymentAttemptStatusDTO {
  if (!transactionStatus) return 'anomaly'
  const norm = transactionStatus.toLowerCase()
  if (norm === 'settlement') return 'paid'
  if (norm === 'capture') {
    return fraudStatus?.toLowerCase() === 'challenge' ? 'anomaly' : 'paid'
  }
  if (norm === 'pending') return 'pending'
  if (norm === 'deny' || norm === 'failure') return 'failed'
  if (norm === 'expire' || norm === 'cancel') return 'expired'
  if (norm === 'refund' || norm === 'partial_refund') return 'refunded'
  return 'anomaly'
}

export function parseMidtransGrossAmountIdr(grossAmount?: string | null): number {
  if (!grossAmount) return 0
  const integerPart = grossAmount.split('.')[0] ?? '0'
  const parsed = Number.parseInt(integerPart, 10)
  return Number.isFinite(parsed) ? parsed : 0
}

export function isMidtransAmountValid(
  mappedStatus: PaymentAttemptStatusDTO,
  providerGrossAmount: number,
  expectedAmount: number
): boolean {
  if (mappedStatus === 'paid') {
    return providerGrossAmount > 0 && providerGrossAmount === expectedAmount
  }
  return providerGrossAmount === 0 || providerGrossAmount === expectedAmount
}

export function verifyMidtransSignatureWithKey(input: {
  orderId: string
  statusCode: string
  grossAmount: string
  signatureKey: string
  serverKey?: string
  isProduction?: boolean
}): boolean {
  if (!input.serverKey) {
    return !input.isProduction
  }

  const raw = `${input.orderId}${input.statusCode}${input.grossAmount}${input.serverKey}`
  const expectedHex = createHash('sha512').update(raw).digest('hex')

  const expectedBuf = Buffer.from(expectedHex, 'utf8')
  const receivedBuf = Buffer.from(input.signatureKey.trim().toLowerCase(), 'utf8')
  if (expectedBuf.length !== receivedBuf.length) {
    return false
  }
  return timingSafeEqual(expectedBuf, receivedBuf)
}
