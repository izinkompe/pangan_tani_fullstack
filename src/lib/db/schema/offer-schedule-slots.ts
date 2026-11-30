import { boolean, index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { offers } from './offers'
import { timestamps } from './timestamps'

export const offerScheduleSlots = pgTable(
  'offer_schedule_slots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    isAvailable: boolean('is_available').notNull().default(true),
    ...timestamps,
  },
  (table) => [index('offer_schedule_slots_offer_id_idx').on(table.offerId)]
)
