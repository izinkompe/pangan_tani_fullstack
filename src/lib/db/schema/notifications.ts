import { boolean, index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { notificationTypeEnum } from './enums'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    eventKey: text('event_key').notNull(),
    type: notificationTypeEnum('type').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    href: text('href'),
    isRead: boolean('is_read').notNull().default(false),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('notifications_user_event_key_unique').on(table.userId, table.eventKey),
    index('notifications_user_unread_created_idx').on(table.userId, table.isRead, table.createdAt),
    index('notifications_user_cursor_idx').on(table.userId, table.createdAt, table.id),
  ]
)
