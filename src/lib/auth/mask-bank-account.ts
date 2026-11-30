export function maskBankAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\s+/g, '')
  if (digits.length === 0) return ''
  if (digits.length <= 4) return '••••'
  return `•••• ${digits.slice(-4)}`
}
