import { pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'
import { bookmarkLists } from './bookmark-lists'
import { offers } from './offers'
import { timestamps } from './timestamps'

export const bookmarkListItems = pgTable(
  'bookmark_list_items',
  {
    listId: uuid('list_id')
      .notNull()
      .references(() => bookmarkLists.id, { onDelete: 'cascade' }),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.listId, table.offerId] })]
)
