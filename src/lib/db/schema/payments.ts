import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { paymentStatusEnum } from './enums'
import { orders } from './orders'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    status: paymentStatusEnum('status').notNull().default('pending'),
    amount: integer('amount').notNull(),
    proofObjectKey: text('proof_object_key'),
    notes: text('notes'),
    verifiedBy: uuid('verified_by').references(() => userProfiles.userId, {
      onDelete: 'set null',
    }),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    rejectionReason: text('rejection_reason'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('payments_order_id_unique').on(table.orderId),
    index('payments_status_idx').on(table.status),
  ]
)
