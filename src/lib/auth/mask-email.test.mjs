import { describe, expect, it } from 'bun:test'
import { maskEmailAddress } from './mask-email'

describe('maskEmailAddress', () => {
  it('masks standard email local parts while preserving domain', () => {
    expect(maskEmailAddress('budi@email.com')).toBe('bu***@email.com')
    expect(maskEmailAddress('petani.subur@pangantani.id')).toBe('pe***@pangantani.id')
  })

  it('masks short local parts safely', () => {
    expect(maskEmailAddress('a@b.id')).toBe('a***@b.id')
    expect(maskEmailAddress('ab@b.id')).toBe('a***@b.id')
  })

  it('returns malformed strings as-is after trimming', () => {
    expect(maskEmailAddress('  invalid-email  ')).toBe('invalid-email')
  })
})
