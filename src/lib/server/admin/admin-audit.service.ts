import { and, desc, eq, gte, lte, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { auditLogs } from '@/lib/db/schema/audit-logs'
import { userProfiles } from '@/lib/db/schema/user-profiles'
import type { AdminAuditLogItem, AdminAuditLogListResponse } from '@/types/api/admin'
import type { AdminAuditLogQueryDTO } from './admin.dto'

export async function listAdminAuditLogs(
  params: AdminAuditLogQueryDTO
): Promise<AdminAuditLogListResponse> {
  const db = getDb()

  const conditions = []

  if (params.action && params.action !== 'all') {
    conditions.push(eq(auditLogs.action, params.action))
  }

  if (params.targetType && params.targetType !== 'all') {
    conditions.push(eq(auditLogs.targetType, params.targetType))
  }

  if (params.actorId) {
    conditions.push(eq(auditLogs.actorId, params.actorId))
  }

  if (params.dateFrom) {
    conditions.push(gte(auditLogs.createdAt, new Date(params.dateFrom)))
  }

  if (params.dateTo) {
    conditions.push(lte(auditLogs.createdAt, new Date(params.dateTo)))
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(auditLogs)
    .where(whereClause)

  const rows = await db
    .select({
      id: auditLogs.id,
      actorId: auditLogs.actorId,
      actorName: userProfiles.name,
      actorEmail: userProfiles.email,
      actorRole: userProfiles.role,
      action: auditLogs.action,
      targetType: auditLogs.targetType,
      targetId: auditLogs.targetId,
      beforeState: auditLogs.beforeState,
      afterState: auditLogs.afterState,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(userProfiles, eq(auditLogs.actorId, userProfiles.userId))
    .where(whereClause)
    .orderBy(desc(auditLogs.createdAt))
    .limit(params.limit)
    .offset(params.offset)

  const items: AdminAuditLogItem[] = rows.map((row) => ({
    id: row.id,
    actorId: row.actorId,
    actorName: row.actorName ?? 'Sistem / Anonim',
    actorEmail: row.actorEmail ?? '-',
    actorRole: row.actorRole ?? undefined,
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    beforeState: (row.beforeState as Record<string, unknown> | null) ?? undefined,
    afterState: (row.afterState as Record<string, unknown> | null) ?? undefined,
    createdAt: row.createdAt.toISOString(),
  }))

  return {
    items,
    total: countResult?.count ?? 0,
  }
}
