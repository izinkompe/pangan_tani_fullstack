import { jsonb, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { farmerTypeEnum } from './enums'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const farmerProfiles = pgTable('farmer_profiles', {
  farmerId: uuid('farmer_id')
    .primaryKey()
    .references(() => userProfiles.userId, { onDelete: 'cascade' }),
  farmerType: farmerTypeEnum('farmer_type').notNull().default('individual'),
  farmName: text('farm_name').notNull(),
  commodities: jsonb('commodities').$type<string[]>().notNull().default([]),
  pickupNotes: text('pickup_notes'),
  ...timestamps,
})
