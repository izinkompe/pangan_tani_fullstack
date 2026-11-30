import { getNeonAuth, isNeonAuthConfigured } from '@/lib/auth/auth'
import { DASHBOARD_COOKIES } from '@/lib/auth/rbac'
import { NextResponse } from 'next/server'

type RouteContext = {
  params: Promise<{ path: string[] }>
}

const SESSION_MUTATING_PREFIXES = new Set([
  'sign-in',
  'sign-up',
  'sign-out',
  'email-otp',
  'verify-email',
  'reset-password',
])

const STALE_SESSION_DATA_COOKIES = [
  'neon-auth.local.session_data',
  '__Secure-neon-auth.local.session_data',
]

function unconfiguredResponse() {
  return NextResponse.json(
    { message: 'Neon Auth belum dikonfigurasi pada environment ini', code: 'AUTH_UNCONFIGURED' },
    { status: 503 }
  )
}

function expireCookieHeader(name: string, secure = false): string {
  return `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`
}

function withClearedStaleCookies(response: Response, pathSegments: string[]): Response {
  const firstSegment = pathSegments[0] ?? ''
  if (!SESSION_MUTATING_PREFIXES.has(firstSegment)) {
    return response
  }

  const headers = new Headers(response.headers)
  for (const cookieName of STALE_SESSION_DATA_COOKIES) {
    headers.append('Set-Cookie', expireCookieHeader(cookieName, cookieName.startsWith('__Secure-')))
  }

  if (firstSegment === 'sign-out') {
    headers.append('Set-Cookie', expireCookieHeader(DASHBOARD_COOKIES.sessionToken))
    headers.append('Set-Cookie', expireCookieHeader(DASHBOARD_COOKIES.sessionRole))
    headers.append('Set-Cookie', expireCookieHeader(DASHBOARD_COOKIES.previewRole))
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export async function GET(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().GET(request, context)
}

export async function POST(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  const resolvedParams = await context.params
  const response = await getNeonAuth()
    .handler()
    .POST(request, {
      params: Promise.resolve(resolvedParams),
    })
  return withClearedStaleCookies(response, resolvedParams.path)
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().PUT(request, context)
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().PATCH(request, context)
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isNeonAuthConfigured()) return unconfiguredResponse()
  return getNeonAuth().handler().DELETE(request, context)
}
