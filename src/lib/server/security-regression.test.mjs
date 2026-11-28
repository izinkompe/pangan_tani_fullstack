import { describe, expect, it } from 'bun:test'
import { mergedEnvSchema } from '@/lib/env'
import { handleRouteError } from '@/lib/server/http/error-handler'
import { OfferIdParamsSchema } from '@/lib/server/offers/offers.dto'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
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
})
