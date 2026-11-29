import { describe, expect, test } from 'bun:test'
import { AdminPaymentQuerySchema } from './admin.dto'
import {
  AdminPaymentItemSchema,
  AdminPaymentReconcileResponseSchema,
  PaymentAttemptStatusSchema,
} from '@/types/api/admin'

describe('admin payment monitoring DTO and schemas', () => {
  test('PaymentAttemptStatusSchema supports seven lifecycle statuses', () => {
    const statuses = ['unpaid', 'pending', 'paid', 'failed', 'expired', 'refunded', 'anomaly']
    for (const status of statuses) {
      expect(PaymentAttemptStatusSchema.safeParse(status).success).toBe(true)
    }
    expect(PaymentAttemptStatusSchema.safeParse('force_paid').success).toBe(false)
  })

  test('AdminPaymentQuerySchema applies defaults and validates limits', () => {
    const defaultQuery = AdminPaymentQuerySchema.parse({})
    expect(defaultQuery.limit).toBe(20)
    expect(defaultQuery.offset).toBe(0)

    const filteredQuery = AdminPaymentQuerySchema.parse({
      status: 'anomaly',
      query: 'Bayam',
      limit: '50',
      offset: '10',
    })
    expect(filteredQuery.status).toBe('anomaly')
    expect(filteredQuery.query).toBe('Bayam')
    expect(filteredQuery.limit).toBe(50)
    expect(filteredQuery.offset).toBe(10)
  })

  test('AdminPaymentItemSchema validates relational names and amounts', () => {
    const parsed = AdminPaymentItemSchema.safeParse({
      id: '22222222-2222-4222-8222-222222222222',
      orderId: '33333333-3333-4333-8333-333333333333',
      buyerName: 'Ahmad Dahlan',
      farmerName: 'Pak Tani Sukses',
      storeName: 'Kebun Berkah Lembang',
      commodityName: 'Tomat Cherry Organik',
      providerOrderId: 'PT-ORD-12345',
      providerTransactionId: 'TRX-MID-98765',
      amount: 45000,
      method: 'QRIS',
      status: 'paid',
      providerStatus: 'settlement',
      isAnomaly: false,
      paidAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    })
    expect(parsed.success).toBe(true)
  })

  test('AdminPaymentReconcileResponseSchema validates gateway reconciliation payload', () => {
    const parsed = AdminPaymentReconcileResponseSchema.safeParse({
      paymentId: '22222222-2222-4222-8222-222222222222',
      providerOrderId: 'PT-ORD-12345',
      previousStatus: 'pending',
      currentStatus: 'paid',
      syncedAt: new Date().toISOString(),
      matched: true,
      note: 'Sinkronisasi sukses: status paid',
    })
    expect(parsed.success).toBe(true)
  })
})
