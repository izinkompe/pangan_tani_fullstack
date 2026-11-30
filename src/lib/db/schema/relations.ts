import { relations } from 'drizzle-orm'
import { bookmarkListItems } from './bookmark-list-items'
import { bookmarkLists } from './bookmark-lists'
import { complaintAttachments } from './complaint-attachments'
import { complaintMessages } from './complaint-messages'
import { complaints } from './complaints'
import { farmerBankAccounts } from './farmer-bank-accounts'
import { farmerFarms } from './farmer-farms'
import { farmerFeaturedOffers } from './farmer-featured-offers'
import { farmerFollows } from './farmer-follows'
import { farmerProfiles } from './farmer-profiles'
import { farmerReviews } from './farmer-reviews'
import { farmerStores } from './farmer-stores'
import { farmerVerifications } from './farmer-verifications'
import { harvestLots } from './harvest-lots'
import { idempotencyKeys } from './idempotency-keys'
import { needRequests } from './need-requests'
import { needResponses } from './need-responses'
import { notifications } from './notifications'
import { offerPhotos } from './offer-photos'
import { offerScheduleSlots } from './offer-schedule-slots'
import { offers } from './offers'
import { orders } from './orders'
import { paymentAttempts } from './payment-attempts'
import { paymentEvents } from './payment-events'
import { refunds } from './refunds'
import { payments } from './payments'
import { reviewHelpfulVotes } from './review-helpful-votes'
import { stockMovements } from './stock-movements'
import { userAddresses } from './user-addresses'
import { userFavoriteOffers } from './user-favorite-offers'
import { userPreferences } from './user-preferences'
import { userProfiles } from './user-profiles'

export const userProfilesRelations = relations(userProfiles, ({ one, many }) => ({
  addresses: many(userAddresses),
  preferences: one(userPreferences, {
    fields: [userProfiles.userId],
    references: [userPreferences.userId],
  }),
  farmerProfile: one(farmerProfiles, {
    fields: [userProfiles.userId],
    references: [farmerProfiles.farmerId],
  }),
  farmerStore: one(farmerStores, {
    fields: [userProfiles.userId],
    references: [farmerStores.farmerId],
  }),
  farmerBankAccount: one(farmerBankAccounts, {
    fields: [userProfiles.userId],
    references: [farmerBankAccounts.farmerId],
  }),
  farms: many(farmerFarms),
  harvestLots: many(harvestLots),
  verifications: many(farmerVerifications),
  offers: many(offers),
  notifications: many(notifications),
}))

export const offersRelations = relations(offers, ({ one, many }) => ({
  farmer: one(userProfiles, {
    fields: [offers.farmerId],
    references: [userProfiles.userId],
  }),
  farm: one(farmerFarms, {
    fields: [offers.farmId],
    references: [farmerFarms.id],
  }),
  harvestLot: one(harvestLots, {
    fields: [offers.harvestLotId],
    references: [harvestLots.id],
  }),
  scheduleSlots: many(offerScheduleSlots),
  photos: many(offerPhotos),
  orders: many(orders),
  featuredBy: many(farmerFeaturedOffers),
  favoritedBy: many(userFavoriteOffers),
}))

export const harvestLotsRelations = relations(harvestLots, ({ one, many }) => ({
  farmer: one(userProfiles, {
    fields: [harvestLots.farmerId],
    references: [userProfiles.userId],
  }),
  farm: one(farmerFarms, {
    fields: [harvestLots.farmId],
    references: [farmerFarms.id],
  }),
  offers: many(offers),
}))

export const ordersRelations = relations(orders, ({ one, many }) => ({
  offer: one(offers, {
    fields: [orders.offerId],
    references: [offers.id],
  }),
  buyer: one(userProfiles, {
    fields: [orders.buyerId],
    references: [userProfiles.userId],
  }),
  farmer: one(userProfiles, {
    fields: [orders.farmerId],
    references: [userProfiles.userId],
  }),
  payment: one(payments, {
    fields: [orders.id],
    references: [payments.orderId],
  }),
  paymentAttempts: many(paymentAttempts),
  stockMovements: many(stockMovements),
  idempotencyKeys: many(idempotencyKeys),
  complaints: many(complaints),
  review: one(farmerReviews, {
    fields: [orders.id],
    references: [farmerReviews.orderId],
  }),
}))

export const bookmarkListsRelations = relations(bookmarkLists, ({ many }) => ({
  items: many(bookmarkListItems),
}))

export const farmerReviewsRelations = relations(farmerReviews, ({ many }) => ({
  helpfulVotes: many(reviewHelpfulVotes),
}))

export const needRequestsRelations = relations(needRequests, ({ many }) => ({
  responses: many(needResponses),
}))

export const complaintsRelations = relations(complaints, ({ many }) => ({
  messages: many(complaintMessages),
  attachments: many(complaintAttachments),
  refunds: many(refunds),
}))

export const refundsRelations = relations(refunds, ({ one }) => ({
  complaint: one(complaints, {
    fields: [refunds.complaintId],
    references: [complaints.id],
  }),
  order: one(orders, {
    fields: [refunds.orderId],
    references: [orders.id],
  }),
  paymentAttempt: one(paymentAttempts, {
    fields: [refunds.paymentAttemptId],
    references: [paymentAttempts.id],
  }),
  processedByUser: one(userProfiles, {
    fields: [refunds.processedBy],
    references: [userProfiles.userId],
  }),
}))

export const paymentAttemptsRelations = relations(paymentAttempts, ({ one, many }) => ({
  order: one(orders, {
    fields: [paymentAttempts.orderId],
    references: [orders.id],
  }),
  events: many(paymentEvents),
}))

export const paymentEventsRelations = relations(paymentEvents, ({ one }) => ({
  paymentAttempt: one(paymentAttempts, {
    fields: [paymentEvents.paymentAttemptId],
    references: [paymentAttempts.id],
  }),
}))

export const farmerFollowsRelations = relations(farmerFollows, ({ one }) => ({
  follower: one(userProfiles, {
    fields: [farmerFollows.userId],
    references: [userProfiles.userId],
  }),
  farmer: one(userProfiles, {
    fields: [farmerFollows.farmerId],
    references: [userProfiles.userId],
  }),
}))
