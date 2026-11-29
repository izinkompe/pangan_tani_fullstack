import { index, integer, numeric, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { needStatusEnum } from './enums'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const needRequests = pgTable(
  'need_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    buyerId: uuid('buyer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    commodityName: text('commodity_name').notNull(),
    category: text('category').notNull(),
    quantityKg: numeric('quantity_kg', { precision: 10, scale: 3 }).notNull(),
    maxPricePerKg: integer('max_price_per_kg'),
    areaName: text('area_name').notNull(),
    neededBy: timestamp('needed_by', { withTimezone: true }).notNull(),
    notes: text('notes'),
    status: needStatusEnum('status').notNull().default('open'),
    ...timestamps,
  },
  (table) => [
    index('need_requests_status_idx').on(table.status),
    index('need_requests_buyer_id_idx').on(table.buyerId),
  ]
)
