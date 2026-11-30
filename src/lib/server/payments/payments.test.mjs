import { createHash } from 'node:crypto'
import { describe, expect, test } from 'bun:test'
import {
  PaymentDetailSchema,
  PaymentSessionResponseSchema,
  PaymentSyncResponseSchema,
} from '@/types/api/payments'
import {
  isMidtransAmountValid,
  mapMidtransStatusToAttemptStatus,
  parseMidtransGrossAmountIdr,
  verifyMidtransSignatureWithKey,
} from './midtrans-helpers'
import { MidtransWebhookPayloadSchema } from './payments.dto'

describe('Midtrans payment mapping & validation', () => {
  test('mapMidtransStatusToAttemptStatus maps all Midtrans lifecycle statuses accurately', () => {
    expect(mapMidtransStatusToAttemptStatus('settlement')).toBe('paid')
    expect(mapMidtransStatusToAttemptStatus('capture', 'accept')).toBe('paid')
    expect(mapMidtransStatusToAttemptStatus('capture', 'challenge')).toBe('anomaly')
    expect(mapMidtransStatusToAttemptStatus('pending')).toBe('pending')
    expect(mapMidtransStatusToAttemptStatus('deny')).toBe('failed')
    expect(mapMidtransStatusToAttemptStatus('failure')).toBe('failed')
    expect(mapMidtransStatusToAttemptStatus('expire')).toBe('expired')
    expect(mapMidtransStatusToAttemptStatus('cancel')).toBe('expired')
    expect(mapMidtransStatusToAttemptStatus('refund')).toBe('refunded')
    expect(mapMidtransStatusToAttemptStatus('partial_refund')).toBe('refunded')
    expect(mapMidtransStatusToAttemptStatus('unknown_status')).toBe('anomaly')
  })

  test('parseMidtransGrossAmountIdr parses decimal and integer rupiah strings', () => {
    expect(parseMidtransGrossAmountIdr('150000.00')).toBe(150000)
    expect(parseMidtransGrossAmountIdr('75500')).toBe(75500)
    expect(parseMidtransGrossAmountIdr('0.00')).toBe(0)
    expect(parseMidtransGrossAmountIdr('invalid')).toBe(0)
  })

  test('isMidtransAmountValid requires positive exact amount for paid status', () => {
    expect(isMidtransAmountValid('paid', 150000, 150000)).toBe(true)
    expect(isMidtransAmountValid('paid', 0, 150000)).toBe(false)
    expect(isMidtransAmountValid('paid', 149000, 150000)).toBe(false)
    expect(isMidtransAmountValid('pending', 0, 150000)).toBe(true)
    expect(isMidtransAmountValid('pending', 149000, 150000)).toBe(false)
  })

  test('verifyMidtransSignatureWithKey validates SHA-512 signature when server key is configured', () => {
    const orderId = 'PT-ORDER123-1'
    const statusCode = '200'
    const grossAmount = '125000.00'
    const serverKey = 'SB-Mid-server-test-key'
    const validSig = createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex')

    expect(
      verifyMidtransSignatureWithKey({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: validSig,
        serverKey,
        isProduction: false,
      })
    ).toBe(true)

    expect(
      verifyMidtransSignatureWithKey({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: 'tampered-signature',
        serverKey,
        isProduction: false,
      })
    ).toBe(false)

    expect(
      verifyMidtransSignatureWithKey({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: 'any',
        isProduction: true,
      })
    ).toBe(false)
  })

  test('payment DTO schemas validate webhook, session, sync, and detail payloads', () => {
    const webhook = MidtransWebhookPayloadSchema.parse({
      order_id: 'PT-12345678-ABC',
      status_code: '200',
      gross_amount: '90000.00',
      signature_key: 'abc123',
      transaction_status: 'settlement',
      payment_type: 'qris',
    })
    expect(webhook.order_id).toBe('PT-12345678-ABC')

    const session = PaymentSessionResponseSchema.parse({
      orderId: '11111111-1111-4111-8111-111111111111',
      attemptId: '22222222-2222-4222-8222-222222222222',
      providerOrderId: 'PT-11111111-ABC',
      snapToken: 'snap-token-123',
      snapRedirectUrl: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-123',
      amount: 90000,
      attemptStatus: 'pending',
      expiresAt: '2026-11-28T08:00:00.000Z',
      isSimulated: false,
      reused: false,
    })
    expect(session.reused).toBe(false)

    const sync = PaymentSyncResponseSchema.parse({
      orderId: '11111111-1111-4111-8111-111111111111',
      orderStatus: 'processing',
      attemptStatus: 'paid',
      providerOrderId: 'PT-11111111-ABC',
      providerStatus: 'settlement',
      method: 'qris',
      paidAt: '2026-11-28T07:45:00.000Z',
      isAnomaly: false,
      anomalyReason: null,
      syncedAt: '2026-11-28T07:45:05.000Z',
    })
    expect(sync.attemptStatus).toBe('paid')

    const detail = PaymentDetailSchema.parse({
      id: '33333333-3333-4333-8333-333333333333',
      orderId: '11111111-1111-4111-8111-111111111111',
      amount: 90000,
      status: 'pending',
      bankName: 'BRI',
      accountNumber: '1234567890',
      accountHolder: 'Petani Mitra',
      paymentDeadline: '2026-11-28T08:00:00.000Z',
      updatedAt: '2026-11-28T07:30:00.000Z',
      providerOrderId: 'PT-11111111-ABC',
      snapToken: 'snap-token-123',
      attemptStatus: 'pending',
      isMidtransConfigured: false,
    })
    expect(detail.attemptStatus).toBe('pending')
  })
})
