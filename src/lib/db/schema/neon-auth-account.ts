import { text, uuid } from 'drizzle-orm/pg-core'
import { neonAuthSchema } from './neon-auth-schema'

export const neonAuthAccount = neonAuthSchema.table('account', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  providerId: text('provider_id').notNull(),
  accountId: text('account_id').notNull(),
})
