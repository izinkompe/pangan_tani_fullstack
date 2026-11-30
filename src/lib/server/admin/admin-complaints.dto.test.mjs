import { describe, expect, test } from 'bun:test'
import {
  AdminComplaintIdParamsSchema,
  AdminComplaintQuerySchema,
  AdminRefundIdParamsSchema,
  CreateAdminRefundBodySchema,
  UpdateAdminComplaintBodySchema,
} from './admin.dto'
import { AdminComplaintItemSchema, AdminRefundItemSchema } from '@/types/api/admin'

describe('admin complaints and refunds DTOs', () => {
  test('AdminComplaintIdParamsSchema and AdminRefundIdParamsSchema validate uuids', () => {
    const validComplaint = AdminComplaintIdParamsSchema.safeParse({
      complaintId: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(validComplaint.success).toBe(true)

    const invalidComplaint = AdminComplaintIdParamsSchema.safeParse({
      complaintId: 'invalid-id',
    })
    expect(invalidComplaint.success).toBe(false)

    const validRefund = AdminRefundIdParamsSchema.safeParse({
      refundId: '123e4567-e89b-12d3-a456-426614174000',
    })
    expect(validRefund.success).toBe(true)
  })

  test('AdminComplaintQuerySchema applies defaults', () => {
    const parsed = AdminComplaintQuerySchema.parse({
      status: 'open',
      type: 'weight_discrepancy',
    })

    expect(parsed.status).toBe('open')
    expect(parsed.type).toBe('weight_discrepancy')
    expect(parsed.limit).toBe(20)
    expect(parsed.offset).toBe(0)
  })

  test('UpdateAdminComplaintBodySchema enforces resolution note length', () => {
    const valid = UpdateAdminComplaintBodySchema.safeParse({
      status: 'resolved',
      resolutionNote: 'Investigasi selesai dan refund telah dikonfirmasi.',
      requiresRefund: true,
    })
    expect(valid.success).toBe(true)

    const tooShort = UpdateAdminComplaintBodySchema.safeParse({
      status: 'resolved',
      resolutionNote: 'ok',
    })
    expect(tooShort.success).toBe(false)
  })

  test('CreateAdminRefundBodySchema requires positive amount and reason', () => {
    const valid = CreateAdminRefundBodySchema.safeParse({
      complaintId: '123e4567-e89b-12d3-a456-426614174000',
      amountIdr: 45000,
      reason: 'Penyesuaian kekurangan timbangan 3 kg',
      refundMethod: 'gateway',
    })
    expect(valid.success).toBe(true)

    const negative = CreateAdminRefundBodySchema.safeParse({
      complaintId: '123e4567-e89b-12d3-a456-426614174000',
      amountIdr: -1000,
      reason: 'Penyesuaian timbangan',
    })
    expect(negative.success).toBe(false)
  })

  test('AdminComplaintItemSchema validates relational fields', () => {
    const payload = {
      id: 'c-123',
      orderId: 'o-456',
      commodityName: 'Beras Rojolele',
      buyerName: 'Warung Bu Siti',
      farmerName: 'Pak Tani Santoso',
      storeName: 'Toko Tani Berkah',
      type: 'weight_discrepancy',
      status: 'open',
      description: 'Berat susut saat penimbangan mandiri di lokasi',
      resolutionNote: null,
      orderTotalPrice: 250000,
      orderQuantityKg: 20,
      confirmedWeightKg: 18.5,
      weightDifferenceKg: 1.5,
      estimatedRefundAmount: 18750,
      requiresRefund: true,
      hasActiveRefund: false,
      refundStatus: null,
      createdAt: '2026-11-28T09:00:00.000Z',
    }

    const result = AdminComplaintItemSchema.safeParse(payload)
    expect(result.success).toBe(true)
  })

  test('AdminRefundItemSchema validates refund transaction item', () => {
    const payload = {
      id: 'ref-123',
      complaintId: 'c-123',
      orderId: 'o-456',
      commodityName: 'Beras Rojolele',
      buyerName: 'Warung Bu Siti',
      referenceCode: 'REF-K9J2M-9021',
      amountIdr: 18750,
      reason: 'Selisih timbang 1.5 kg',
      status: 'completed',
      refundMethod: 'gateway',
      processedByName: 'Admin Operasional',
      confirmedAt: '2026-11-28T10:00:00.000Z',
      createdAt: '2026-11-28T09:30:00.000Z',
    }

    const result = AdminRefundItemSchema.safeParse(payload)
    expect(result.success).toBe(true)
  })
})
