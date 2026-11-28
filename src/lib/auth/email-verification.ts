export function isUserEmailUnverified(
  user: { isEmailVerified?: boolean; emailVerifiedAt?: string | null } | null | undefined
): boolean {
  return Boolean(user && (user.isEmailVerified === false || user.emailVerifiedAt === null))
}

export function isEmailNotVerifiedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false
  }
  const record = error as { code?: unknown; status?: unknown; message?: unknown }
  const normalizedCode = typeof record.code === 'string' ? record.code.trim().toUpperCase() : ''
  if (normalizedCode === 'EMAIL_NOT_VERIFIED' || normalizedCode === 'EMAIL_NOT_CONFIRMED') {
    return true
  }
  if (
    record.status === 403 &&
    typeof record.message === 'string' &&
    /email.*not.*verif|verif.*email|belum.*verif/i.test(record.message)
  ) {
    return true
  }
  return false
}

export function buildVerifyEmailHref(options: {
  email?: string | null
  next?: string | null
}): string {
  const params = new URLSearchParams()
  const email = options.email?.trim()
  const next = options.next?.trim()
  if (email) {
    params.set('email', email)
  }
  if (next) {
    params.set('next', next)
  }
  const query = params.toString()
  return query ? `/verify-email?${query}` : '/verify-email'
}
