import { timestamps } from './timestamps'
import { sql } from 'drizzle-orm'
import {
  boolean,
  doublePrecision,
  index,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { userProfiles } from './user-profiles'

export const userAddresses = pgTable(
  'user_addresses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    areaName: text('area_name').notNull(),
    fullAddress: text('full_address').notNull(),
    latitude: doublePrecision('latitude').notNull(),
    longitude: doublePrecision('longitude').notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    notes: text('notes'),
    ...timestamps,
  },
  (table) => [
    index('user_addresses_user_id_idx').on(table.userId),
    uniqueIndex('user_addresses_single_default_idx')
      .on(table.userId)
      .where(sql`${table.isDefault} = true`),
  ]
)
