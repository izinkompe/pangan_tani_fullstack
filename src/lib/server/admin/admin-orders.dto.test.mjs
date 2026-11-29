import { describe, expect, test } from 'bun:test'
import {
  AdminOrderIdParamsSchema,
  AdminOrderQuerySchema,
  ModerateAdminOfferBodySchema,
} from './admin.dto'
import {
  AdminOrderDetailSchema,
  AdminOrderItemSchema,
  ModerateOfferRequestSchema,
} from '@/types/api/admin'

describe('admin order and moderation DTOs', () => {
  test('AdminOrderIdParamsSchema validates uuid', () => {
    const valid = AdminOrderIdParamsSchema.safeParse({
      orderId: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(valid.success).toBe(true)

    const invalid = AdminOrderIdParamsSchema.safeParse({
      orderId: 'not-a-uuid',
    })
    expect(invalid.success).toBe(false)
  })

  test('AdminOrderQuerySchema applies defaults and transforms anomalyOnly', () => {
    const parsed = AdminOrderQuerySchema.parse({
      status: 'processing',
      anomalyOnly: 'true',
    })

    expect(parsed.status).toBe('processing')
    expect(parsed.anomalyOnly).toBe(true)
    expect(parsed.limit).toBe(20)
    expect(parsed.offset).toBe(0)
  })

  test('AdminOrderItemSchema validates order item with relational names', () => {
    const payload = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      commodityName: 'Beras Pandan Wangi',
      buyerName: 'Restoran Berkah',
      farmerName: 'Pak Joko Subagyo',
      storeName: 'Toko Tani Makmur',
      quantityKg: 25.5,
      pricePerKg: 14000,
      totalPrice: 357000,
      confirmedWeightKg: 25.5,
      status: 'ready_for_pickup',
      scheduleDate: '2026-11-30',
      scheduleSlot: '08:00 - 10:00',
      proposedScheduleSlot: null,
      scheduleProposalStatus: 'none',
      hasDispute: false,
      hasAnomaly: false,
      paymentDeadlineAt: '2026-11-29T10:00:00.000Z',
      receiptConfirmedAt: null,
      createdAt: '2026-11-28T08:00:00.000Z',
    }

    const result = AdminOrderItemSchema.safeParse(payload)
    expect(result.success).toBe(true)
  })

  test('AdminOrderDetailSchema validates timeline, complaints, and attempts', () => {
    const payload = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      commodityName: 'Cabai Merah Keriting',
      buyerName: 'Ibu Rahmawati',
      farmerName: 'Bapak Sugeng',
      storeName: 'Toko Kebun Sugeng',
      quantityKg: 10,
      pricePerKg: 35000,
      totalPrice: 350000,
      confirmedWeightKg: null,
      status: 'disputed',
      scheduleDate: '2026-11-29',
      scheduleSlot: '09:00 - 11:00',
      proposedScheduleSlot: null,
      scheduleProposalStatus: 'none',
      hasDispute: true,
      hasAnomaly: false,
      paymentDeadlineAt: '2026-11-28T12:00:00.000Z',
      receiptConfirmedAt: null,
      pickupAddressSnapshot: 'Jl. Raya Kebun No. 42, Sleman',
      timeline: [
        {
          id: 'step-created',
          title: 'Pesanan Dibuat',
          description: 'Pesanan dibuat oleh Ibu Rahmawati',
          timestamp: '2026-11-28T08:00:00.000Z',
          status: 'completed',
        },
      ],
      complaints: [
        {
          id: 'c-1',
          type: 'quality_issue',
          status: 'open',
          description: 'Sebagian komoditas layu saat serah terima',
          createdAt: '2026-11-28T11:00:00.000Z',
        },
      ],
      paymentAttempts: [
        {
          id: 'pay-1',
          providerOrderId: 'SNAP-12345',
          amount: 350000,
          status: 'paid',
          method: 'qris',
          createdAt: '2026-11-28T08:05:00.000Z',
        },
      ],
      createdAt: '2026-11-28T08:00:00.000Z',
    }

    const result = AdminOrderDetailSchema.safeParse(payload)
    expect(result.success).toBe(true)
  })

  test('ModerateAdminOfferBodySchema enforces min 10 chars reason when closing offer', () => {
    const active = ModerateAdminOfferBodySchema.safeParse({ status: 'active' })
    expect(active.success).toBe(true)

    const closedNoReason = ModerateAdminOfferBodySchema.safeParse({ status: 'closed' })
    expect(closedNoReason.success).toBe(false)

    const closedShortReason = ModerateAdminOfferBodySchema.safeParse({
      status: 'closed',
      reason: 'Pendek',
    })
    expect(closedShortReason.success).toBe(false)

    const closedValidReason = ModerateAdminOfferBodySchema.safeParse({
      status: 'closed',
      reason: 'Harga komoditas melebihi batas batas wajar pasar',
    })
    expect(closedValidReason.success).toBe(true)

    const clientSchemaValid = ModerateOfferRequestSchema.safeParse({
      status: 'closed',
      reason: 'Harga komoditas melebihi batas batas wajar pasar',
    })
    expect(clientSchemaValid.success).toBe(true)
  })
})
