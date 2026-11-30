import { sql } from 'drizzle-orm'
import { check, index, numeric, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { commodityConditionEnum } from './enums'
import { farmerFarms } from './farmer-farms'
import { userProfiles } from './user-profiles'

export const harvestLots = pgTable(
  'harvest_lots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    farmId: uuid('farm_id').references(() => farmerFarms.id, { onDelete: 'set null' }),
    commodityName: text('commodity_name').notNull(),
    category: text('category').notNull(),
    condition: commodityConditionEnum('condition').notNull(),
    harvestDate: timestamp('harvest_date', { withTimezone: true }).notNull(),
    totalHarvestedKg: numeric('total_harvested_kg', { precision: 10, scale: 3 }).notNull(),
    allocatedKg: numeric('allocated_kg', { precision: 10, scale: 3 }).notNull().default('0.000'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('harvest_lots_total_positive', sql`${table.totalHarvestedKg} > 0`),
    check('harvest_lots_allocated_non_negative', sql`${table.allocatedKg} >= 0`),
    check(
      'harvest_lots_allocated_lte_total',
      sql`${table.allocatedKg} <= ${table.totalHarvestedKg}`
    ),
    index('idx_harvest_lots_farmer_date').on(table.farmerId, table.harvestDate),
  ]
)
