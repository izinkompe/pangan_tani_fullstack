import { boolean, index, jsonb, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { paymentAttempts } from './payment-attempts'
import { timestamps } from './timestamps'

export const paymentEvents = pgTable(
  'payment_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    paymentAttemptId: uuid('payment_attempt_id')
      .notNull()
      .references(() => paymentAttempts.id, { onDelete: 'cascade' }),
    providerOrderId: text('provider_order_id').notNull(),
    dedupeKey: text('dedupe_key').notNull(),
    eventType: text('event_type').notNull(),
    status: text('status').notNull(),
    sanitizedPayload: jsonb('sanitized_payload'),
    isAnomaly: boolean('is_anomaly').notNull().default(false),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('payment_events_dedupe_key_unique').on(table.dedupeKey),
    index('payment_events_attempt_id_idx').on(table.paymentAttemptId),
    index('payment_events_provider_order_id_idx').on(table.providerOrderId),
  ]
)
