import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { verificationStatusEnum } from './enums'
import { userProfiles } from './user-profiles'
import { timestamps } from './timestamps'

export const farmerVerifications = pgTable(
  'farmer_verifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'cascade' }),
    idCardNumber: text('id_card_number').notNull(),
    identityObjectKey: text('identity_object_key').notNull(),
    farmObjectKey: text('farm_object_key').notNull(),
    status: verificationStatusEnum('status').notNull().default('pending'),
    reviewerId: uuid('reviewer_id').references(() => userProfiles.userId, {
      onDelete: 'set null',
    }),
    reviewNotes: text('review_notes'),
    identityReviewNote: text('identity_review_note'),
    farmReviewNote: text('farm_review_note'),
    profileReviewNote: text('profile_review_note'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index('farmer_verifications_farmer_id_idx').on(table.farmerId),
    index('farmer_verifications_status_idx').on(table.status),
  ]
)
