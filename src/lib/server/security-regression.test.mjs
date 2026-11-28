import { describe, expect, it } from 'bun:test'
import { maskBankAccountNumber } from '@/lib/auth/mask-bank-account'
import { mergedEnvSchema } from '@/lib/env'
import { UpdateFarmerStoreBodySchema } from '@/lib/server/farmers/farmers.dto'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { AdjustOfferStockBodySchema, OfferIdParamsSchema } from '@/lib/server/offers/offers.dto'
import { escapeCsvCell } from '@/lib/server/admin/admin-csv'
import { toPublicOfferDTO } from '@/lib/server/offers/offers.mapper'
import {
  FarmerProposeScheduleBodySchema,
  FarmerRestockDecisionBodySchema,
  OrderIdParamsSchema,
  OrderListQuerySchema,
} from '@/lib/server/orders/orders.dto'
import { assertOwnedObjectKey } from '@/lib/server/storage/upload-key'
import { PresignUploadBodySchema } from '@/lib/server/storage/uploads.dto'
import { MAX_IMAGE_UPLOAD_BYTES } from '@/lib/validation/file-upload'
import { BuyerRegisterRequestSchema } from '@/types/api/auth'

describe('Fullstack security regression suite', () => {
  it('rejects upload presign requests larger than 2 MB or unsupported MIME types', () => {
    const oversize = PresignUploadBodySchema.safeParse({
      purpose: 'payment_proof',
      mimeType: 'image/jpeg',
      sizeBytes: MAX_IMAGE_UPLOAD_BYTES + 1,
    })
    expect(oversize.success).toBe(false)

    const badMime = PresignUploadBodySchema.safeParse({
      purpose: 'payment_proof',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
    })
    expect(badMime.success).toBe(false)

    const valid = PresignUploadBodySchema.safeParse({
      purpose: 'payment_proof',
      mimeType: 'image/webp',
      sizeBytes: MAX_IMAGE_UPLOAD_BYTES,
    })
    expect(valid.success).toBe(true)
  })

  it('strips/ignores role field from public buyer registration schema', () => {
    const parsed = BuyerRegisterRequestSchema.parse({
      name: 'Pembeli Uji',
      email: 'pembeli@example.com',
      password: 'Password123!',
      password_confirmation: 'Password123!',
      role: 'admin',
    })
    expect('role' in parsed).toBe(false)
  })

  it('blocks NEXT_PUBLIC_AUTH_RELAXED=true in production env', () => {
    const result = mergedEnvSchema.safeParse({
      NODE_ENV: 'production',
      NEXT_PUBLIC_APP_URL: 'https://pangantani.id',
      NEXT_PUBLIC_AUTH_RELAXED: 'true',
    })
    expect(result.success).toBe(false)
  })

  it('enforces UUID format on offer and order route params', () => {
    expect(OfferIdParamsSchema.safeParse({ id: 'not-a-uuid' }).success).toBe(false)
    expect(OrderIdParamsSchema.safeParse({ id: '../etc/passwd' }).success).toBe(false)
    expect(
      OrderIdParamsSchema.safeParse({ id: '00000000-0000-4000-8000-000000000401' }).success
    ).toBe(true)
  })

  it('never leaks internal error messages in 500 responses', async () => {
    const res = handleRouteError(new Error('DATABASE_URL=postgres://secret:pass@host/db'))
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.message).not.toContain('postgres://')
    expect(body.code).toBe('INTERNAL_SERVER_ERROR')
  })

  it('strips precise address and coordinates from PublicOfferDTO', () => {
    const now = new Date()
    const dto = toPublicOfferDTO(
      {
        id: '00000000-0000-4000-8000-000000000201',
        farmerId: '00000000-0000-4000-8000-000000000002',
        farmerName: 'Budi Santoso',
        farmId: '00000000-0000-4000-8000-000000000101',
        commodityName: 'Tomat Ceri',
        category: 'sayuran',
        condition: 'surplus',
        conditionNote: null,
        surplusReason: null,
        estimatedPortionNote: null,
        status: 'active',
        description: 'Surplus panen pagi',
        pricePerKg: 14000,
        minOrderKg: '1.000',
        availableStockKg: '20.000',
        reservedStockKg: '0.000',
        soldStockKg: '0.000',
        dynamicPriceRule: null,
        dynamicPriceStartsAt: null,
        harvestDate: now,
        orderDeadline: now,
        pickupAddressArea: 'Lembang, Bandung Barat',
        pickupFullAddress: 'Jl. Rahasia No. 123',
        latitude: -6.8167,
        longitude: 107.6167,
        createdAt: now,
        updatedAt: now,
      },
      new Map(),
      new Map()
    )

    expect('pickupFullAddress' in dto).toBe(false)
    expect('pickupAddressFull' in dto).toBe(false)
    expect('latitude' in dto).toBe(false)
    expect('longitude' in dto).toBe(false)
    expect(dto.pickupAddressArea).toBe('Lembang, Bandung Barat')
  })

  it('enforces aligned farmer order and stock adjustment contracts', () => {
    expect(OrderListQuerySchema.safeParse({ status: 'processing' }).success).toBe(true)
    expect(OrderListQuerySchema.safeParse({ status: 'payment_verified' }).success).toBe(false)
    expect(
      FarmerRestockDecisionBodySchema.safeParse({ decision: 'restocked', note: 'Masih segar' })
        .success
    ).toBe(true)
    expect(
      AdjustOfferStockBodySchema.safeParse({
        availableStockKg: 12.5,
        condition: 'grade_b',
        closeOffer: false,
      }).success
    ).toBe(true)
    expect(
      FarmerProposeScheduleBodySchema.safeParse({
        date: '2026-11-29',
        startTime: '09:00',
        endTime: '11:00',
        reason: 'Panen mundur karena hujan',
      }).success
    ).toBe(true)
  })

  it('validates store media URLs and masks bank account numbers safely', () => {
    expect(
      UpdateFarmerStoreBodySchema.safeParse({
        storeName: 'Kebun Sejahtera',
        logoImage: 'https://cdn.pangantani.id/store_logo/123.webp',
      }).success
    ).toBe(true)

    expect(
      UpdateFarmerStoreBodySchema.safeParse({
        storeName: 'Kebun Sejahtera',
        logoImage: 'javascript:alert(1)',
      }).success
    ).toBe(false)

    expect(
      UpdateFarmerStoreBodySchema.safeParse({
        storeName: 'Kebun Sejahtera',
        coverImage: 'data:text/html,<script>alert(1)</script>',
      }).success
    ).toBe(false)

    expect(maskBankAccountNumber('123401002345501')).toBe('•••• 5501')
  })

  it('rejects IDOR and path traversal in upload object keys', () => {
    expect(
      assertOwnedObjectKey('payment_proof/user-1/proof.jpg', 'payment_proof', 'user-1', 'bukti')
    ).toBe('payment_proof/user-1/proof.jpg')

    expect(() =>
      assertOwnedObjectKey('payment_proof/user-2/proof.jpg', 'payment_proof', 'user-1', 'bukti')
    ).toThrow()

    expect(() =>
      assertOwnedObjectKey(
        'farmer_identity/user-1/../user-2/ktp.jpg',
        'farmer_identity',
        'user-1',
        'KTP'
      )
    ).toThrow()

    expect(() =>
      assertOwnedObjectKey('avatar/user-1/a.jpg', 'payment_proof', 'user-1', 'bukti')
    ).toThrow()
  })

  it('neutralizes spreadsheet formula injection in CSV export cells', () => {
    expect(escapeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"')
    expect(escapeCsvCell('+1+1')).toBe('"\'+1+1"')
    expect(escapeCsvCell('-2+3')).toBe('"\'-2+3"')
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe('"\'@SUM(A1:A2)"')
    expect(escapeCsvCell('Tomat, Ceri')).toBe('"Tomat, Ceri"')
    expect(escapeCsvCell('Lembang')).toBe('Lembang')
  })
})
