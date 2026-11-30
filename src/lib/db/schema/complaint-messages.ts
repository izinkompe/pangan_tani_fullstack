import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { complaints } from './complaints'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const complaintMessages = pgTable(
  'complaint_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    complaintId: uuid('complaint_id')
      .notNull()
      .references(() => complaints.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    message: text('message').notNull(),
    ...timestamps,
  },
  (table) => [index('complaint_messages_complaint_id_idx').on(table.complaintId)]
)
