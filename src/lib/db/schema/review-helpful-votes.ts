import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import { farmerReviews } from './farmer-reviews'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const reviewHelpfulVotes = pgTable(
  'review_helpful_votes',
  {
    reviewId: uuid('review_id')
      .notNull()
      .references(() => farmerReviews.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.reviewId, table.userId] })]
)
