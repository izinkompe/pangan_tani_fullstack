import { index, integer, numeric, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { needRequests } from './need-requests'
import { offers } from './offers'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const needResponses = pgTable(
  'need_responses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    needRequestId: uuid('need_request_id')
      .notNull()
      .references(() => needRequests.id, { onDelete: 'cascade' }),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    offeredQuantityKg: numeric('offered_quantity_kg', { precision: 10, scale: 3 }).notNull(),
    pricePerKg: integer('price_per_kg').notNull(),
    message: text('message'),
    ...timestamps,
  },
  (table) => [index('need_responses_need_request_id_idx').on(table.needRequestId)]
)
