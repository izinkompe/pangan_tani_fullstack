import { text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { neonAuthSchema } from './neon-auth-schema'

export const neonAuthVerification = neonAuthSchema.table('verification', {
  id: uuid('id').defaultRandom().primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})
