import { describe, expect, it } from 'bun:test'
import {
  SaveAddressBodySchema,
  UpdateProfileBodySchema,
  VerifyPhoneBodySchema,
} from './profile.dto'

describe('profile DTO schemas', () => {
  it('accepts buyer address payload without explicit coordinates and applies defaults', () => {
    const parsed = SaveAddressBodySchema.parse({
      label: 'Rumah Utama',
      areaName: 'Sleman, DI Yogyakarta',
      fullAddress: 'Jl. Kaliurang Km 7 No. 12',
      setAsDefault: true,
    })

    expect(parsed.latitude).toBe(-6.2)
    expect(parsed.longitude).toBe(106.816666)
    expect(parsed.setAsDefault).toBe(true)
  })

  it('accepts both otpCode and code for phone verification', () => {
    const fromFrontend = VerifyPhoneBodySchema.parse({
      phone: '081234567890',
      otpCode: '123456',
    })
    expect(fromFrontend.code).toBe('123456')

    const fromBackend = VerifyPhoneBodySchema.parse({
      phone: '081234567890',
      code: '654321',
    })
    expect(fromBackend.code).toBe('654321')

    expect(VerifyPhoneBodySchema.safeParse({ phone: '081234567890' }).success).toBe(false)
  })

  it('accepts empty phone string and frontend AccountPreferences shape on profile update', () => {
    const parsed = UpdateProfileBodySchema.parse({
      name: 'Ibu Ratna',
      phone: '',
      preferences: {
        orderStatusUpdates: true,
        harvestReminders: false,
        reminderRadiusKm: 10,
        marketingEmails: false,
        showOrganizationOnReceipts: true,
      },
    })

    expect(parsed.phone).toBe('')
    expect(parsed.preferences?.orderStatusUpdates).toBe(true)
    expect(parsed.preferences?.reminderRadiusKm).toBe(10)
  })
})
