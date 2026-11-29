import { timestamps } from './timestamps'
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
import { orders } from './orders'
import { userProfiles } from './user-profiles'

export const farmerReviews = pgTable(
  'farmer_reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    buyerId: uuid('buyer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: text('comment').notNull(),
    farmerReply: text('farmer_reply'),
    farmerRepliedAt: timestamp('farmer_replied_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('farmer_reviews_order_id_unique').on(table.orderId),
    check('farmer_reviews_rating_range', sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
    index('farmer_reviews_farmer_id_idx').on(table.farmerId),
  ]
)
