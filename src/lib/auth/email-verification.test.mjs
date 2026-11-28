import { describe, expect, it } from 'bun:test'
import {
  buildVerifyEmailHref,
  isEmailNotVerifiedError,
  isUserEmailUnverified,
} from './email-verification'

describe('isUserEmailUnverified', () => {
  it('returns false for null or undefined user', () => {
    expect(isUserEmailUnverified(null)).toBe(false)
    expect(isUserEmailUnverified(undefined)).toBe(false)
  })

  it('returns true when isEmailVerified is false or emailVerifiedAt is null', () => {
    expect(isUserEmailUnverified({ isEmailVerified: false })).toBe(true)
    expect(isUserEmailUnverified({ emailVerifiedAt: null })).toBe(true)
    expect(isUserEmailUnverified({ isEmailVerified: false, emailVerifiedAt: null })).toBe(true)
  })

  it('returns false for verified user', () => {
    expect(
      isUserEmailUnverified({
        isEmailVerified: true,
        emailVerifiedAt: '2026-11-28T00:00:00.000Z',
      })
    ).toBe(false)
  })
})

describe('isEmailNotVerifiedError', () => {
  it('matches Better Auth and Neon Auth email unverified error codes', () => {
    expect(isEmailNotVerifiedError({ code: 'EMAIL_NOT_VERIFIED', status: 403 })).toBe(true)
    expect(isEmailNotVerifiedError({ code: 'email_not_confirmed', status: 403 })).toBe(true)
  })

  it('matches 403 status with email verification message', () => {
    expect(isEmailNotVerifiedError({ status: 403, message: 'Email not verified' })).toBe(true)
  })

  it('returns false for non-matching errors', () => {
    expect(isEmailNotVerifiedError({ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 })).toBe(false)
    expect(isEmailNotVerifiedError({ status: 401, message: 'Unauthorized' })).toBe(false)
    expect(isEmailNotVerifiedError(null)).toBe(false)
  })
})

describe('buildVerifyEmailHref', () => {
  it('builds href with email and next params', () => {
    expect(buildVerifyEmailHref({ email: 'user@example.com', next: '/dashboard' })).toBe(
      '/verify-email?email=user%40example.com&next=%2Fdashboard'
    )
  })

  it('builds href with only next or only email', () => {
    expect(buildVerifyEmailHref({ next: '/profil' })).toBe('/verify-email?next=%2Fprofil')
    expect(buildVerifyEmailHref({ email: 'user@example.com' })).toBe(
      '/verify-email?email=user%40example.com'
    )
  })

  it('builds base href when options are empty', () => {
    expect(buildVerifyEmailHref({})).toBe('/verify-email')
  })
})
