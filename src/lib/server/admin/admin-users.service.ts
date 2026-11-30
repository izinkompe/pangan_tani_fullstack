import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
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
  limit?: number
  offset?: number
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
  const limit = Math.min(100, Math.max(1, params?.limit ?? 50))
  const offset = Math.max(0, params?.offset ?? 0)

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
    .limit(limit)
    .offset(offset)

  if (users.length === 0) {
    return []
  }

  const userIds = users.map((user) => user.id)

  const [orderCountRows, offerCountRows] = await Promise.all([
    db
      .select({
        buyerId: orders.buyerId,
        count: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(inArray(orders.buyerId, userIds))
      .groupBy(orders.buyerId),
    db
      .select({
        farmerId: offers.farmerId,
        count: sql<number>`count(*)::int`,
      })
      .from(offers)
      .where(inArray(offers.farmerId, userIds))
      .groupBy(offers.farmerId),
  ])

  const orderCountByBuyer = new Map(orderCountRows.map((row) => [row.buyerId, row.count]))
  const offerCountByFarmer = new Map(offerCountRows.map((row) => [row.farmerId, row.count]))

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
  if (params.actorId === params.targetUserId) {
    throw new ApiError(
      400,
      'Administrator tidak dapat mengubah peran akunnya sendiri',
      'SELF_ROLE_CHANGE_FORBIDDEN'
    )
  }

  const db = getDb()

  const updatedUser = await db.transaction(async (tx) => {
    const [targetUser] = await tx
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, params.targetUserId))
      .limit(1)

    if (!targetUser) {
      throw new ApiError(404, 'Pengguna tidak ditemukan', 'NOT_FOUND')
    }

    const previousRole = targetUser.role
    if (previousRole === params.newRole) {
      return targetUser
    }

    const [updated] = await tx
      .update(userProfiles)
      .set({
        role: params.newRole,
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, params.targetUserId))
      .returning()

    await tx.insert(auditLogs).values({
      actorId: params.actorId,
      action: 'user_role_updated',
      targetType: 'user',
      targetId: params.targetUserId,
      beforeState: { role: previousRole },
      afterState: { role: params.newRole, reason: params.reason },
    })

    return updated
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
