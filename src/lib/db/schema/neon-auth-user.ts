import { boolean, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { neonAuthSchema } from './neon-auth-schema'

export const neonAuthUser = neonAuthSchema.table('user', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  emailVerified: boolean('emailVerified').notNull(),
  image: text('image'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull(),
})
