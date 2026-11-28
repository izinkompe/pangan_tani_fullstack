import { z } from 'zod'
import {
  NotificationSchema,
  NotificationTypeSchema,
  type Notification,
} from '@/types/api/notifications'

const RawNotificationSchema = z.object({
  id: z.string(),
  userId: z.string().optional(),
  type: NotificationTypeSchema,
  title: z.string(),
  message: z.string(),
  link: z.string().nullable().optional(),
  href: z.string().nullable().optional(),
  isRead: z.boolean(),
  createdAt: z.string(),
})

function normalizeNotificationPayload(raw: z.infer<typeof RawNotificationSchema>): Notification {
  return NotificationSchema.parse({
    id: raw.id,
    userId: raw.userId ?? '',
    type: raw.type,
    title: raw.title,
    message: raw.message,
    link: raw.link ?? raw.href ?? undefined,
    isRead: raw.isRead,
    createdAt: raw.createdAt,
  })
}

export const NotificationResponseSchema: z.ZodType<Notification> = RawNotificationSchema.transform(
  normalizeNotificationPayload
)

export const NotificationListResponseSchema: z.ZodType<Notification[]> = z.union([
  z.array(NotificationResponseSchema),
  z
    .object({
      items: z.array(NotificationResponseSchema),
      nextCursor: z.string().nullable().optional(),
      unreadCount: z.number().int().nonnegative().optional(),
    })
    .transform((page) => page.items),
])
