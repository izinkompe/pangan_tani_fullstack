import 'server-only'
import type { NextResponse } from 'next/server'
import { DASHBOARD_COOKIES } from '@/lib/auth/rbac'
import { env } from '@/lib/env'
import type { UserRole } from '@/types/api/auth'

const isSecureCookie = env.NODE_ENV === 'production'

const SESSION_COOKIE_OPTIONS = {
  path: '/',
  maxAge: 60 * 60 * 24,
  sameSite: 'lax' as const,
  secure: isSecureCookie,
  httpOnly: true,
}

export function applySessionRoleCookiesToResponse(response: NextResponse, role: UserRole): void {
  response.cookies.set(DASHBOARD_COOKIES.sessionRole, role, SESSION_COOKIE_OPTIONS)
  response.cookies.set(DASHBOARD_COOKIES.sessionToken, 'active', SESSION_COOKIE_OPTIONS)
}

export function clearSessionRoleCookiesOnResponse(response: NextResponse): void {
  response.cookies.delete(DASHBOARD_COOKIES.sessionToken)
  response.cookies.delete(DASHBOARD_COOKIES.sessionRole)
  response.cookies.delete(DASHBOARD_COOKIES.previewRole)
}
