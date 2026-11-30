import { describe, expect, it } from 'bun:test'
import { AuthMeResponseSchema, AuthSessionResponseSchema } from './auth-response'

describe('auth response schemas', () => {
  it('normalizes backend /me envelope with snake_case user, addresses, and verification', () => {
    const payload = {
      user: {
        id: 7,
        name: 'Budi Santoso',
        email: 'budi@example.com',
        email_verified_at: null,
        role: 'farmer',
        phone: null,
        organization: null,
        preferences: { high_contrast: false, text_scale: 1 },
        created_at: '2026-11-27T07:00:00.000000Z',
        updated_at: '2026-11-27T07:00:00.000000Z',
      },
      addresses: [
        {
          id: 3,
          label: 'Kebun Utama',
          address: 'Jl. Melati No. 12',
          area: 'Sleman, DI Yogyakarta',
          latitude: '-7.7155600',
          longitude: '110.3555600',
          instructions: 'Masuk gang sebelah balai desa',
        },
      ],
      verification: {
        status: 'approved',
      },
    }

    const parsed = AuthMeResponseSchema.parse(payload)
    expect(parsed).not.toBeNull()
    expect(parsed?.id).toBe('7')
    expect(parsed?.phone).toBe('')
    expect(parsed?.isEmailVerified).toBe(false)
    expect(parsed?.emailVerifiedAt).toBeUndefined()
    expect(parsed?.isVerifiedFarmer).toBe(true)
    expect(parsed?.addresses?.[0]).toEqual({
      id: '3',
      label: 'Kebun Utama',
      fullAddress: 'Jl. Melati No. 12',
      areaName: 'Sleman, DI Yogyakarta',
      latitude: -7.71556,
      longitude: 110.35556,
      isDefault: true,
      notes: 'Masuk gang sebelah balai desa',
    })
  })

  it('accepts null for unauthenticated /me responses and valid camelCase mock user', () => {
    expect(AuthMeResponseSchema.parse(null)).toBeNull()

    const mockUser = {
      id: 'usr-pb-01',
      name: 'Ibu Ratna',
      email: 'ratna@example.com',
      phone: '081234567890',
      role: 'buyer',
      createdAt: '2026-11-27T00:00:00.000Z',
      updatedAt: '2026-11-27T00:00:00.000Z',
    }
    const parsed = AuthMeResponseSchema.parse(mockUser)
    expect(parsed?.id).toBe('usr-pb-01')
    expect(parsed?.role).toBe('buyer')
  })

  it('normalizes backend login session payload and rejects malformed payloads', () => {
    const loginPayload = {
      token: 'plain-text-token',
      token_type: 'Bearer',
      expires_in: 86400,
      user: {
        id: 12,
        name: 'Sari Pembeli',
        email: 'sari@example.com',
        email_verified_at: '2026-11-27T07:00:00.000000Z',
        role: 'buyer',
        phone: null,
        created_at: '2026-11-27T07:00:00.000000Z',
        updated_at: '2026-11-27T07:00:00.000000Z',
      },
    }

    const parsed = AuthSessionResponseSchema.parse(loginPayload)
    expect(parsed.token).toBe('plain-text-token')
    expect(parsed.user.id).toBe('12')
    expect(parsed.user.isEmailVerified).toBe(true)

    expect(AuthMeResponseSchema.safeParse({ unexpected: true }).success).toBe(false)
    expect(AuthSessionResponseSchema.safeParse({ token: 'abc' }).success).toBe(false)
  })

  it('accepts the direct /api/auth/me payload with nullable profile fields and timestamps', () => {
    const mePayload = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      role: 'buyer',
      name: 'Sari Pembeli',
      email: 'sari@example.com',
      phone: null,
      isEmailVerified: false,
      emailVerifiedAt: null,
      isPhoneVerified: false,
      organization: null,
      avatarUrl: null,
      isVerifiedFarmer: false,
      onboardingCompleted: true,
      verificationStatus: 'draft',
      createdAt: '2026-11-28T00:00:00.000Z',
      updatedAt: '2026-11-28T00:00:00.000Z',
      addresses: [
        {
          id: '660e8400-e29b-41d4-a716-446655440000',
          label: 'Rumah',
          areaName: 'Sleman, DI Yogyakarta',
          fullAddress: 'Jl. Kaliurang Km 7',
          latitude: -7.75,
          longitude: 110.38,
          isDefault: true,
        },
      ],
      preferences: {
        notifyExpiringOffers: true,
        notifyPriceDrops: true,
        notifyOrderUpdates: true,
        notifyNeedsBoard: true,
        preferredCategories: [],
        maxRadiusKm: 25,
      },
    }

    const parsed = AuthMeResponseSchema.parse(mePayload)
    expect(parsed).not.toBeNull()
    expect(parsed?.id).toBe(mePayload.id)
    expect(parsed?.phone).toBe('')
    expect(parsed?.isPhoneVerified).toBe(false)
    expect(parsed?.isEmailVerified).toBe(false)
    expect(parsed?.onboardingCompleted).toBe(true)
    expect(parsed?.verificationStatus).toBe('draft')
    expect(parsed?.createdAt).toBe(mePayload.createdAt)
    expect(parsed?.updatedAt).toBe(mePayload.updatedAt)
    expect(parsed?.addresses?.[0]?.notes).toBeUndefined()
  })

  it('normalizes the full register-farmer session response with onboardingCompleted and farmerType', () => {
    const registerFarmerPayload = {
      user: {
        id: '550e8400-e29b-41d4-a716-446655440001',
        role: 'farmer',
        name: 'Pak Budi',
        email: 'budi.petani@example.com',
        phone: '081234567890',
        isEmailVerified: true,
        emailVerifiedAt: '2026-11-28T04:00:00.000Z',
        isPhoneVerified: false,
        organization: 'Kelompok Tani Harapan',
        isVerifiedFarmer: false,
        verificationStatus: 'pending',
        onboardingCompleted: true,
        farmerType: 'poktan',
        createdAt: '2026-11-28T04:00:00.000Z',
        updatedAt: '2026-11-28T04:00:00.000Z',
      },
    }

    const parsed = AuthSessionResponseSchema.parse(registerFarmerPayload)
    expect(parsed.user.role).toBe('farmer')
    expect(parsed.user.isEmailVerified).toBe(true)
    expect(parsed.user.onboardingCompleted).toBe(true)
    expect(parsed.user.verificationStatus).toBe('pending')
    expect(parsed.user.farmerType).toBe('poktan')
  })
})
