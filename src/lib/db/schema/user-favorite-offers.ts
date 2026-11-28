import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import { offers } from './offers'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const userFavoriteOffers = pgTable(
  'user_favorite_offers',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.userId, table.offerId] })]
)
