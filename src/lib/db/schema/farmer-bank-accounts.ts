import { boolean, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const farmerBankAccounts = pgTable('farmer_bank_accounts', {
  farmerId: uuid('farmer_id')
    .primaryKey()
    .references(() => userProfiles.userId, { onDelete: 'cascade' }),
  bankName: text('bank_name').notNull(),
  accountNumber: text('account_number').notNull(),
  accountHolderName: text('account_holder_name').notNull(),
  isVerified: boolean('is_verified').notNull().default(false),
  ...timestamps,
})
