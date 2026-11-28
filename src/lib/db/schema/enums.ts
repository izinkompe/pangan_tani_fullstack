import { pgEnum } from 'drizzle-orm/pg-core'

export const userRoleEnum = pgEnum('user_role', ['buyer', 'farmer', 'admin'])

export const farmerTypeEnum = pgEnum('farmer_type', [
  'individual',
  'farmer_group',
  'cooperative',
  'agribusiness',
])

export const verificationStatusEnum = pgEnum('verification_status', [
  'pending',
  'approved',
  'rejected',
])

export const offerStatusEnum = pgEnum('offer_status', ['draft', 'active', 'closed', 'expired'])

export const commodityConditionEnum = pgEnum('commodity_condition', [
  'fresh_surplus',
  'ripe_urgent',
  'grade_b',
  'cosmetic_imperfect',
])

export const orderStatusEnum = pgEnum('order_status', [
  'pending_payment',
  'payment_submitted',
  'payment_verified',
  'ready_for_pickup',
  'completed',
  'cancelled',
  'disputed',
])

export const scheduleProposalStatusEnum = pgEnum('schedule_proposal_status', [
  'none',
  'pending',
  'accepted',
  'rejected',
])

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'under_review',
  'verified',
  'rejected',
  'expired',
])

export const stockMovementTypeEnum = pgEnum('stock_movement_type', [
  'reserve',
  'release',
  'sold',
  'adjustment',
  'restock',
])

export const needStatusEnum = pgEnum('need_status', ['open', 'fulfilled', 'closed'])

export const complaintTypeEnum = pgEnum('complaint_type', [
  'weight_discrepancy',
  'quality_issue',
  'pickup_failure',
  'cancellation_request',
  'other',
])

export const complaintStatusEnum = pgEnum('complaint_status', [
  'open',
  'in_investigation',
  'resolved',
  'closed',
])

export const notificationTypeEnum = pgEnum('notification_type', [
  'order_update',
  'payment_reminder',
  'payment_verified',
  'schedule_proposal',
  'matched_offer',
  'system_alert',
])
