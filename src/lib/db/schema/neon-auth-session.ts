import { text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { neonAuthSchema } from './neon-auth-schema'

export const neonAuthSession = neonAuthSchema.table('session', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull(),
})
