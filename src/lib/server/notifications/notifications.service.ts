import 'server-only'
import { and, desc, eq, lt, or, sql } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { notifications } from '@/lib/db/schema'
import { buildKvKey, deleteKvKey, getOrSetKvCache } from '@/lib/server/cache/kv-cache'
import type {
  NotificationListQueryDTO,
  OwnerNotificationDTO,
  OwnerNotificationsPageDTO,
} from './notifications.dto'

export interface EmitNotificationInput {
  userId: string
  eventKey: string
  type: OwnerNotificationDTO['type']
  title: string
  message: string
  href?: string | null
  emailTo?: string | null
}

function unreadCountKvKey(userId: string): string {
  return buildKvKey('notif', 'unread', userId)
}

export async function invalidateUnreadCountCache(userIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(userIds))
  await Promise.all(uniqueIds.map((id) => deleteKvKey(unreadCountKvKey(id))))
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return getOrSetKvCache<number>(unreadCountKvKey(userId), 60, async () => {
    const db = getDb()
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
    return row?.count ?? 0
  })
}

export async function emitNotifications(entries: EmitNotificationInput[]): Promise<void> {
  if (entries.length === 0) return
  const db = getDb()

  await db
    .insert(notifications)
    .values(
      entries.map((entry) => ({
        userId: entry.userId,
        eventKey: entry.eventKey,
        type: entry.type,
        title: entry.title,
        message: entry.message,
        href: entry.href ?? null,
      }))
    )
    .onConflictDoNothing()

  await invalidateUnreadCountCache(entries.map((e) => e.userId))
}

function parseCursor(cursor?: string): { createdAt: Date; id: string } | null {
  if (!cursor) return null
  const [iso, id] = cursor.split('|')
  if (!iso || !id) return null
  const createdAt = new Date(iso)
  if (Number.isNaN(createdAt.getTime())) return null
  return { createdAt, id }
}

export async function listNotificationsPage(
  userId: string,
  query: NotificationListQueryDTO
): Promise<OwnerNotificationsPageDTO> {
  const db = getDb()
  const conditions = [eq(notifications.userId, userId)]
  if (query.unreadOnly) {
    conditions.push(eq(notifications.isRead, false))
  }

  const parsedCursor = parseCursor(query.cursor)
  if (parsedCursor) {
    const cursorCond = or(
      lt(notifications.createdAt, parsedCursor.createdAt),
      and(
        eq(notifications.createdAt, parsedCursor.createdAt),
        lt(notifications.id, parsedCursor.id)
      )
    )
    if (cursorCond) conditions.push(cursorCond)
  }

  const [rows, unreadCount] = await Promise.all([
    db
      .select({
        id: notifications.id,
        type: notifications.type,
        title: notifications.title,
        message: notifications.message,
        href: notifications.href,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(query.limit + 1),
    getUnreadNotificationCount(userId),
  ])

  const hasMore = rows.length > query.limit
  const pageRows = hasMore ? rows.slice(0, query.limit) : rows
  const last = pageRows[pageRows.length - 1]
  const nextCursor = hasMore && last ? `${last.createdAt.toISOString()}|${last.id}` : null

  return {
    items: pageRows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    })),
    nextCursor,
    unreadCount,
  }
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
): Promise<OwnerNotificationDTO> {
  const db = getDb()
  const [updated] = await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      message: notifications.message,
      href: notifications.href,
      isRead: notifications.isRead,
      createdAt: notifications.createdAt,
    })

  if (!updated) {
    throw new ApiError(404, 'Notifikasi tidak ditemukan', 'NOT_FOUND')
  }

  await invalidateUnreadCountCache([userId])
  return { ...updated, createdAt: updated.createdAt.toISOString() }
}

export async function markAllNotificationsRead(userId: string): Promise<{ success: true }> {
  const db = getDb()
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))

  await invalidateUnreadCountCache([userId])
  return { success: true }
}
