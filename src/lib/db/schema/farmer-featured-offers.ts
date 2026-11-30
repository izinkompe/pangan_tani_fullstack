import { integer, pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import { offers } from './offers'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const farmerFeaturedOffers = pgTable(
  'farmer_featured_offers',
  {
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.farmerId, table.offerId] })]
)
