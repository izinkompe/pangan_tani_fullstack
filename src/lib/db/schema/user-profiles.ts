import { boolean, index, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { userRoleEnum } from './enums'
import { neonAuthUser } from './neon-auth-user'
import { timestamps } from './timestamps'

export const userProfiles = pgTable(
  'user_profiles',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => neonAuthUser.id, { onDelete: 'cascade' }),
    role: userRoleEnum('role').notNull().default('buyer'),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone'),
    phoneVerified: boolean('phone_verified').notNull().default(false),
    organization: text('organization'),
    avatarUrl: text('avatar_url'),
    isVerifiedFarmer: boolean('is_verified_farmer').notNull().default(false),
    ...timestamps,
  },
  (table) => [index('user_profiles_role_idx').on(table.role)]
)
