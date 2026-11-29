import { describe, expect, it } from 'bun:test'
import { maskBankAccountNumber } from './mask-bank-account'

describe('maskBankAccountNumber', () => {
  it('masks standard account numbers keeping only last 4 digits', () => {
    expect(maskBankAccountNumber('123401002345501')).toBe('•••• 5501')
    expect(maskBankAccountNumber('1234 5678 9012')).toBe('•••• 9012')
  })

  it('handles short and empty strings safely', () => {
    expect(maskBankAccountNumber('1234')).toBe('••••')
    expect(maskBankAccountNumber('12')).toBe('••••')
    expect(maskBankAccountNumber('   ')).toBe('')
  })
})
