import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { complaintStatusEnum, complaintTypeEnum } from './enums'
import { orders } from './orders'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const complaints = pgTable(
  'complaints',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    buyerId: uuid('buyer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    type: complaintTypeEnum('type').notNull(),
    status: complaintStatusEnum('status').notNull().default('open'),
    description: text('description').notNull(),
    resolutionNote: text('resolution_note'),
    ...timestamps,
  },
  (table) => [
    index('complaints_order_id_idx').on(table.orderId),
    index('complaints_buyer_id_idx').on(table.buyerId),
    index('complaints_farmer_id_idx').on(table.farmerId),
  ]
)
