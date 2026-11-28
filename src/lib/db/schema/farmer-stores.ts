import { boolean, jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const farmerStores = pgTable('farmer_stores', {
  farmerId: uuid('farmer_id')
    .primaryKey()
    .references(() => userProfiles.userId, { onDelete: 'cascade' }),
  storeName: text('store_name').notNull(),
  bio: text('bio'),
  logoUrl: text('logo_url'),
  coverUrl: text('cover_url'),
  areaName: text('area_name').notNull(),
  operatingHours: text('operating_hours'),
  pickupInstructions: text('pickup_instructions'),
  primaryCommodities: jsonb('primary_commodities').$type<string[]>().notNull().default([]),
  isOpen: boolean('is_open').notNull().default(true),
  ...timestamps,
})
