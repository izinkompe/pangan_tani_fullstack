import { index, numeric, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { stockMovementTypeEnum } from './enums'
import { offers } from './offers'
import { orders } from './orders'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const stockMovements = pgTable(
  'stock_movements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
    actorId: uuid('actor_id').references(() => userProfiles.userId, { onDelete: 'set null' }),
    type: stockMovementTypeEnum('type').notNull(),
    quantityKg: numeric('quantity_kg', { precision: 10, scale: 3 }).notNull(),
    reason: text('reason'),
    ...timestamps,
  },
  (table) => [index('stock_movements_offer_id_idx').on(table.offerId)]
)
