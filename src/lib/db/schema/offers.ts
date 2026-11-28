import { timestamps } from './timestamps'
import { sql } from 'drizzle-orm'
import {
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { commodityConditionEnum, offerStatusEnum } from './enums'
import { farmerFarms } from './farmer-farms'
import { harvestLots } from './harvest-lots'
import { userProfiles } from './user-profiles'

export interface DynamicPriceRuleRecord {
  startPrice: number
  minPrice: number
  dropIntervalHours: number
  dropAmount: number
}

export const offers = pgTable(
  'offers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    farmId: uuid('farm_id').references(() => farmerFarms.id, { onDelete: 'set null' }),
    harvestLotId: uuid('harvest_lot_id').references(() => harvestLots.id, {
      onDelete: 'set null',
    }),
    commodityName: text('commodity_name').notNull(),
    category: text('category').notNull(),
    condition: commodityConditionEnum('condition').notNull(),
    conditionNote: text('condition_note'),
    surplusReason: text('surplus_reason'),
    estimatedPortionNote: text('estimated_portion_note'),
    status: offerStatusEnum('status').notNull().default('draft'),
    description: text('description').notNull(),
    pricePerKg: integer('price_per_kg').notNull(),
    minOrderKg: numeric('min_order_kg', { precision: 10, scale: 3 }).notNull().default('1.000'),
    availableStockKg: numeric('available_stock_kg', { precision: 10, scale: 3 }).notNull(),
    reservedStockKg: numeric('reserved_stock_kg', { precision: 10, scale: 3 })
      .notNull()
      .default('0.000'),
    soldStockKg: numeric('sold_stock_kg', { precision: 10, scale: 3 }).notNull().default('0.000'),
    unfitStockKg: numeric('unfit_stock_kg', { precision: 10, scale: 3 }).notNull().default('0.000'),
    harvestDate: timestamp('harvest_date', { withTimezone: true }).notNull(),
    orderDeadline: timestamp('order_deadline', { withTimezone: true }).notNull(),
    pickupAddressArea: text('pickup_address_area').notNull(),
    pickupFullAddress: text('pickup_full_address').notNull(),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    dynamicPriceRule: jsonb('dynamic_price_rule').$type<DynamicPriceRuleRecord | null>(),
    dynamicPriceStartsAt: timestamp('dynamic_price_starts_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    check('offers_available_stock_non_negative', sql`${table.availableStockKg} >= 0`),
    check('offers_reserved_stock_non_negative', sql`${table.reservedStockKg} >= 0`),
    check('offers_sold_stock_non_negative', sql`${table.soldStockKg} >= 0`),
    check('offers_unfit_stock_non_negative', sql`${table.unfitStockKg} >= 0`),
    check('offers_price_positive', sql`${table.pricePerKg} > 0`),
    index('offers_status_deadline_idx').on(table.status, table.orderDeadline),
    index('offers_farmer_status_idx').on(table.farmerId, table.status),
    index('offers_category_status_idx').on(table.category, table.status),
  ]
)
