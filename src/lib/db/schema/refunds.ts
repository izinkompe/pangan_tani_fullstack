import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { complaints } from './complaints'
import { refundMethodEnum, refundStatusEnum } from './enums'
import { orders } from './orders'
import { paymentAttempts } from './payment-attempts'
import { timestamps } from './timestamps'
import { userProfiles } from './user-profiles'

export const refunds = pgTable(
  'refunds',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    complaintId: uuid('complaint_id')
      .notNull()
      .references(() => complaints.id, { onDelete: 'restrict' }),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'restrict' }),
    paymentAttemptId: uuid('payment_attempt_id').references(() => paymentAttempts.id, {
      onDelete: 'set null',
    }),
    referenceCode: text('reference_code').notNull(),
    amountIdr: integer('amount_idr').notNull(),
    reason: text('reason').notNull(),
    status: refundStatusEnum('status').notNull().default('pending'),
    refundMethod: refundMethodEnum('refund_method').notNull().default('gateway'),
    processedBy: uuid('processed_by').references(() => userProfiles.userId, {
      onDelete: 'set null',
    }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    check('refunds_amount_positive', sql`${table.amountIdr} > 0`),
    uniqueIndex('refunds_reference_code_uq').on(table.referenceCode),
    index('refunds_complaint_id_idx').on(table.complaintId),
    index('refunds_order_id_idx').on(table.orderId),
    index('refunds_status_idx').on(table.status),
  ]
)
