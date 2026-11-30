import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { maskIdCardNumber, PatchFarmerVerificationBodySchema } from './farmer-verification.dto'

describe('farmer-verification.dto', () => {
  it('masks NIK keeping only the last 4 digits', () => {
    assert.equal(maskIdCardNumber('3201012345678901'), '************8901')
    assert.equal(maskIdCardNumber('1234'), '1234')
  })

  it('requires at least one field in PatchFarmerVerificationBodySchema', () => {
    const empty = PatchFarmerVerificationBodySchema.safeParse({})
    assert.equal(empty.success, false)

    const partial = PatchFarmerVerificationBodySchema.safeParse({
      identityObjectKey: 'farmer_identity/user-1/ktp.jpg',
    })
    assert.equal(partial.success, true)
  })

  it('validates 16-digit NIK format when provided', () => {
    const invalidNik = PatchFarmerVerificationBodySchema.safeParse({
      idCardNumber: '12345',
    })
    assert.equal(invalidNik.success, false)

    const validNik = PatchFarmerVerificationBodySchema.safeParse({
      idCardNumber: '3201012345678901',
    })
    assert.equal(validNik.success, true)
  })
})
