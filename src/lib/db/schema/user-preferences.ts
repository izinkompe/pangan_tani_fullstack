import { boolean, integer, jsonb, pgTable, uuid } from 'drizzle-orm/pg-core'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const userPreferences = pgTable('user_preferences', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => userProfiles.userId, { onDelete: 'cascade' }),
  notifyExpiringOffers: boolean('notify_expiring_offers').notNull().default(true),
  notifyPriceDrops: boolean('notify_price_drops').notNull().default(true),
  notifyOrderUpdates: boolean('notify_order_updates').notNull().default(true),
  notifyNeedsBoard: boolean('notify_needs_board').notNull().default(true),
  preferredCategories: jsonb('preferred_categories').$type<string[]>().notNull().default([]),
  maxRadiusKm: integer('max_radius_km').notNull().default(25),
  ...timestamps,
})
