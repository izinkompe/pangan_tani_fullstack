import { jsonb, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { orders } from './orders'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const idempotencyKeys = pgTable(
  'idempotency_keys',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    buyerId: uuid('buyer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    responseSnapshot: jsonb('response_snapshot').notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex('idempotency_keys_buyer_key_unique').on(table.buyerId, table.key)]
)
