import 'server-only'
import { createNeonAuth, type NeonAuth } from '@neondatabase/auth/next/server'
import { env } from '@/lib/env'

let cachedAuth: NeonAuth | null = null

export function isNeonAuthConfigured(): boolean {
  return Boolean(
    env.NEON_AUTH_BASE_URL &&
    env.NEON_AUTH_COOKIE_SECRET &&
    env.NEON_AUTH_COOKIE_SECRET.length >= 32
  )
}

export function getNeonAuth(): NeonAuth {
  if (!isNeonAuthConfigured() || !env.NEON_AUTH_BASE_URL || !env.NEON_AUTH_COOKIE_SECRET) {
    throw new Error('NEON_AUTH_BASE_URL dan NEON_AUTH_COOKIE_SECRET belum dikonfigurasi')
  }
  if (!cachedAuth) {
    cachedAuth = createNeonAuth({
      baseUrl: env.NEON_AUTH_BASE_URL,
      cookies: {
        secret: env.NEON_AUTH_COOKIE_SECRET,
      },
    })
  }
  return cachedAuth
}
