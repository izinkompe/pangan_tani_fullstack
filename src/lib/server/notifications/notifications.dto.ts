import { z } from 'zod'

export const NotificationIdParamsSchema = z.object({
  id: z.string().check(z.uuid({ error: 'ID notifikasi harus berupa UUID yang valid' })),
})

export const NotificationListQuerySchema = z.object({
  cursor: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
})

export type NotificationListQueryDTO = z.output<typeof NotificationListQuerySchema>

export interface OwnerNotificationDTO {
  id: string
  type:
    | 'order_update'
    | 'payment_reminder'
    | 'payment_verified'
    | 'schedule_proposal'
    | 'schedule_response'
    | 'matched_offer'
    | 'farmer_verification_update'
    | 'complaint_update'
    | 'system_alert'
  title: string
  message: string
  href: string | null
  isRead: boolean
  createdAt: string
}

export interface OwnerNotificationsPageDTO {
  items: OwnerNotificationDTO[]
  nextCursor: string | null
  unreadCount: number
}
