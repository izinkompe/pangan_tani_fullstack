import { numeric, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { timestamps } from './timestamps'

export const carbonFactors = pgTable(
  'carbon_factors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    category: text('category').notNull(),
    label: text('label').notNull(),
    co2eKgPerKg: numeric('co2e_kg_per_kg', { precision: 8, scale: 3 }).notNull(),
    source: text('source').notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex('carbon_factors_category_unique').on(table.category)]
)
