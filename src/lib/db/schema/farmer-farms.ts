import { timestamps } from './timestamps'
import { boolean, doublePrecision, index, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { farmStatusEnum } from './enums'
import { userProfiles } from './user-profiles'

export const farmerFarms = pgTable(
  'farmer_farms',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    areaName: text('area_name').notNull(),
    fullAddress: text('full_address').notNull(),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    commodities: jsonb('commodities').$type<string[]>().notNull().default([]),
    pickupNotes: text('pickup_notes'),
    status: farmStatusEnum('status').notNull().default('active'),
    isPrimary: boolean('is_primary').notNull().default(false),
    ...timestamps,
  },
  (table) => [index('farmer_farms_farmer_id_idx').on(table.farmerId)]
)
