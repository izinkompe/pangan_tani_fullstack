import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const bookmarkLists = pgTable(
  'bookmark_lists',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    ...timestamps,
  },
  (table) => [index('bookmark_lists_user_id_idx').on(table.userId)]
)
