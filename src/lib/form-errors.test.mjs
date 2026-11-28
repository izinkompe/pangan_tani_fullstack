import { describe, expect, it } from 'bun:test'
import { getFieldErrorMessages } from './form-errors'

describe('getFieldErrorMessages', () => {
  it('extracts messages from strings and error objects', () => {
    expect(
      getFieldErrorMessages(['Email wajib diisi', { message: 'Kata sandi terlalu pendek' }])
    ).toEqual([{ message: 'Email wajib diisi' }, { message: 'Kata sandi terlalu pendek' }])
  })

  it('skips empty, null, undefined, and invalid error values', () => {
    expect(
      getFieldErrorMessages([
        '',
        null,
        undefined,
        123,
        {},
        { message: '' },
        { message: null },
        { message: undefined },
        { message: 'Valid error' },
      ])
    ).toEqual([{ message: 'Valid error' }])
  })
})
