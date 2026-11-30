import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const farmerFollows = pgTable(
  'farmer_follows',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.userId, table.farmerId] })]
)
