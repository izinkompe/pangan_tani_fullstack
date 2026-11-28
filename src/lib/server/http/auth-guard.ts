import 'server-only'
import { cache } from 'react'
import { eq } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getNeonAuth, isNeonAuthConfigured } from '@/lib/auth/auth'
import { hasPermission, type Permission } from '@/lib/auth/rbac'
import { getDb } from '@/lib/db'
import { userProfiles } from '@/lib/db/schema'
import type { UserRole } from '@/types/api/auth'

export interface ServerSession {
  userId: string
  email: string
  name: string
  role: UserRole
  isVerifiedFarmer: boolean
  emailVerified: boolean
}

export const getServerSession = cache(async (): Promise<ServerSession | null> => {
  if (!isNeonAuthConfigured()) {
    return null
  }

  const auth = getNeonAuth()
  const { data } = await auth.getSession({
    query: { disableCookieCache: 'true' },
  })
  const sessionUser = data?.user
  if (!sessionUser?.id) {
    return null
  }

  const emailVerified = Boolean(sessionUser.emailVerified)
  const db = getDb()
  const existing = await db
    .select({
      userId: userProfiles.userId,
      role: userProfiles.role,
      name: userProfiles.name,
      email: userProfiles.email,
      isVerifiedFarmer: userProfiles.isVerifiedFarmer,
    })
    .from(userProfiles)
    .where(eq(userProfiles.userId, sessionUser.id))
    .limit(1)

  if (existing[0]) {
    return {
      ...existing[0],
      emailVerified,
    }
  }

  return {
    userId: sessionUser.id,
    email: sessionUser.email,
    name: sessionUser.name,
    role: 'buyer',
    isVerifiedFarmer: false,
    emailVerified,
  }
})

export async function requireSession(): Promise<ServerSession> {
  const session = await getServerSession()
  if (!session) {
    throw new ApiError(401, 'Sesi tidak ditemukan. Silakan masuk terlebih dahulu.', 'UNAUTHORIZED')
  }
  return session
}

export async function requireRole(allowedRoles: ReadonlyArray<UserRole>): Promise<ServerSession> {
  const session = await requireSession()
  if (!allowedRoles.includes(session.role)) {
    throw new ApiError(403, 'Anda tidak memiliki akses untuk tindakan ini.', 'FORBIDDEN')
  }
  return session
}

export async function requirePermission(permission: Permission): Promise<ServerSession> {
  const session = await requireSession()
  if (!hasPermission(session.role, permission)) {
    throw new ApiError(403, 'Izin akses ditolak.', 'FORBIDDEN')
  }
  return session
}

export function withAuth<TArgs extends unknown[], TResult>(
  handler: (session: ServerSession, ...args: TArgs) => Promise<TResult>
) {
  return async (...args: TArgs): Promise<TResult> => {
    const session = await requireSession()
    return handler(session, ...args)
  }
}
