import { index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { complaintMessages } from './complaint-messages'
import { complaints } from './complaints'
import { timestamps } from './timestamps'

export const complaintAttachments = pgTable(
  'complaint_attachments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    complaintId: uuid('complaint_id')
      .notNull()
      .references(() => complaints.id, { onDelete: 'cascade' }),
    messageId: uuid('message_id').references(() => complaintMessages.id, { onDelete: 'cascade' }),
    objectKey: text('object_key').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    ...timestamps,
  },
  (table) => [index('complaint_attachments_complaint_id_idx').on(table.complaintId)]
)
