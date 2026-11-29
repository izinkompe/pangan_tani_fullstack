import { index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { offers } from './offers'
import { timestamps } from './timestamps'

export const offerPhotos = pgTable(
  'offer_photos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    objectKey: text('object_key').notNull(),
    url: text('url').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    ...timestamps,
  },
  (table) => [index('offer_photos_offer_id_idx').on(table.offerId)]
)
