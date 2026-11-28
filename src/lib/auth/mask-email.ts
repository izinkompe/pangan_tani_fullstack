export function maskEmailAddress(email: string): string {
  const trimmed = email.trim()
  const atIndex = trimmed.indexOf('@')
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return trimmed
  }

  const localPart = trimmed.slice(0, atIndex)
  const domainPart = trimmed.slice(atIndex)
  if (localPart.length <= 2) {
    return `${localPart[0]}***${domainPart}`
  }

  return `${localPart.slice(0, 2)}***${domainPart}`
}
