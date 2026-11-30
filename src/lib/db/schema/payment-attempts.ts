import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { paymentAttemptStatusEnum } from './enums'
import { orders } from './orders'
import { timestamps } from './timestamps'

export const paymentAttempts = pgTable(
  'payment_attempts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    providerOrderId: text('provider_order_id').notNull(),
    providerTransactionId: text('provider_transaction_id'),
    amount: integer('amount').notNull(),
    method: text('method'),
    status: paymentAttemptStatusEnum('status').notNull().default('pending'),
    providerStatus: text('provider_status'),
    snapToken: text('snap_token'),
    snapRedirectUrl: text('snap_redirect_url'),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    lastSyncedAt: timestamp('last_synced_at', { withTimezone: true }),
    rawStatusResponse: jsonb('raw_status_response'),
    isAnomaly: boolean('is_anomaly').notNull().default(false),
    anomalyReason: text('anomaly_reason'),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('payment_attempts_provider_order_id_unique').on(table.providerOrderId),
    index('payment_attempts_order_id_idx').on(table.orderId),
    index('payment_attempts_status_idx').on(table.status),
    index('payment_attempts_is_anomaly_idx').on(table.isAnomaly),
  ]
)
