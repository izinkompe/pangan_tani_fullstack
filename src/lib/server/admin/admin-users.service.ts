import { and, desc, eq, ilike, or } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { auditLogs } from '@/lib/db/schema/audit-logs'
import { offers } from '@/lib/db/schema/offers'
import { orders } from '@/lib/db/schema/orders'
import { userProfiles } from '@/lib/db/schema/user-profiles'
import type { AdminUserItem } from '@/types/api/admin'
import type { UserRole } from '@/types/api/auth'

export async function listAdminUsers(params?: {
  role?: string
  query?: string
}): Promise<AdminUserItem[]> {
  const db = getDb()

  const conditions = []

  if (params?.role && params.role !== 'all') {
    conditions.push(eq(userProfiles.role, params.role as UserRole))
  }

  if (params?.query && params.query.trim()) {
    const q = `%${params.query.trim()}%`
    conditions.push(
      or(ilike(userProfiles.name, q), ilike(userProfiles.email, q), ilike(userProfiles.phone, q))
    )
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const users = await db
    .select({
      id: userProfiles.userId,
      name: userProfiles.name,
      email: userProfiles.email,
      phone: userProfiles.phone,
      role: userProfiles.role,
      organization: userProfiles.organization,
      isVerifiedFarmer: userProfiles.isVerifiedFarmer,
      createdAt: userProfiles.createdAt,
    })
    .from(userProfiles)
    .where(whereClause)
    .orderBy(desc(userProfiles.createdAt))

  const allOrders = await db
    .select({
      buyerId: orders.buyerId,
    })
    .from(orders)

  const allOffers = await db
    .select({
      farmerId: offers.farmerId,
    })
    .from(offers)

  const orderCountByBuyer = new Map<string, number>()
  for (const o of allOrders) {
    orderCountByBuyer.set(o.buyerId, (orderCountByBuyer.get(o.buyerId) ?? 0) + 1)
  }

  const offerCountByFarmer = new Map<string, number>()
  for (const off of allOffers) {
    offerCountByFarmer.set(off.farmerId, (offerCountByFarmer.get(off.farmerId) ?? 0) + 1)
  }

  return users.map((user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? '-',
    role: user.role,
    organization: user.organization ?? undefined,
    isVerifiedFarmer: user.role === 'farmer' ? user.isVerifiedFarmer : undefined,
    orderCount: orderCountByBuyer.get(user.id) ?? 0,
    offerCount: offerCountByFarmer.get(user.id) ?? 0,
    createdAt: user.createdAt.toISOString(),
  }))
}

export async function updateAdminUserRole(params: {
  actorId: string
  targetUserId: string
  newRole: UserRole
  reason: string
}): Promise<AdminUserItem> {
  const db = getDb()

  const [targetUser] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, params.targetUserId))
    .limit(1)

  if (!targetUser) {
    throw new ApiError(404, 'Pengguna tidak ditemukan', 'NOT_FOUND')
  }

  const previousRole = targetUser.role

  if (previousRole === params.newRole) {
    return {
      id: targetUser.userId,
      name: targetUser.name,
      email: targetUser.email,
      phone: targetUser.phone ?? '-',
      role: targetUser.role,
      organization: targetUser.organization ?? undefined,
      isVerifiedFarmer: targetUser.role === 'farmer' ? targetUser.isVerifiedFarmer : undefined,
      createdAt: targetUser.createdAt.toISOString(),
    }
  }

  const [updatedUser] = await db
    .update(userProfiles)
    .set({
      role: params.newRole,
    })
    .where(eq(userProfiles.userId, params.targetUserId))
    .returning()

  await db.insert(auditLogs).values({
    actorId: params.actorId,
    action: 'user_role_updated',
    targetType: 'user',
    targetId: params.targetUserId,
    beforeState: { role: previousRole },
    afterState: { role: params.newRole, reason: params.reason },
  })

  return {
    id: updatedUser.userId,
    name: updatedUser.name,
    email: updatedUser.email,
    phone: updatedUser.phone ?? '-',
    role: updatedUser.role,
    organization: updatedUser.organization ?? undefined,
    isVerifiedFarmer: updatedUser.role === 'farmer' ? updatedUser.isVerifiedFarmer : undefined,
    createdAt: updatedUser.createdAt.toISOString(),
  }
}
