import { timestamps } from './timestamps'
import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { orderStatusEnum, restockDecisionEnum, scheduleProposalStatusEnum } from './enums'
import { offers } from './offers'
import { userProfiles } from './user-profiles'

export interface OrderSnapshotSlot {
  id: string
  date: string
  startTime: string
  endTime: string
}

export interface OrderSnapshotBankAccount {
  bankName: string
  accountNumber: string
  accountHolderName: string
}

export interface OrderSnapshotBuyerAddress {
  label: string
  areaName: string
  fullAddress: string
}

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    offerId: uuid('offer_id')
      .notNull()
      .references(() => offers.id, { onDelete: 'restrict' }),
    buyerId: uuid('buyer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'restrict' }),
    farmerId: uuid('farmer_id')
      .notNull()
      .references(() => userProfiles.userId, { onDelete: 'restrict' }),
    status: orderStatusEnum('status').notNull().default('pending_payment'),
    commodityNameSnapshot: text('commodity_name_snapshot').notNull(),
    pricePerKgSnapshot: integer('price_per_kg_snapshot').notNull(),
    quantityKg: numeric('quantity_kg', { precision: 10, scale: 3 }).notNull(),
    totalPrice: integer('total_price').notNull(),
    confirmedWeightKg: numeric('confirmed_weight_kg', { precision: 10, scale: 3 }),
    weightDiscrepancyNote: text('weight_discrepancy_note'),
    scheduleSlotSnapshot: jsonb('schedule_slot_snapshot').$type<OrderSnapshotSlot>().notNull(),
    proposedScheduleSlot: jsonb('proposed_schedule_slot').$type<OrderSnapshotSlot | null>(),
    scheduleProposalStatus: scheduleProposalStatusEnum('schedule_proposal_status')
      .notNull()
      .default('none'),
    scheduleProposalNote: text('schedule_proposal_note'),
    receiptConfirmedAt: timestamp('receipt_confirmed_at', { withTimezone: true }),
    restockDecision: restockDecisionEnum('restock_decision'),
    restockDecidedAt: timestamp('restock_decided_at', { withTimezone: true }),
    restockNote: text('restock_note'),
    bankAccountSnapshot: jsonb('bank_account_snapshot').$type<OrderSnapshotBankAccount>().notNull(),
    pickupAddressSnapshot: text('pickup_address_snapshot').notNull(),
    buyerAddressSnapshot: jsonb('buyer_address_snapshot').$type<OrderSnapshotBuyerAddress | null>(),
    contactName: text('contact_name'),
    contactPhone: text('contact_phone'),
    notes: text('notes'),
    paymentDeadlineAt: timestamp('payment_deadline_at', { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [
    check('orders_quantity_positive', sql`${table.quantityKg} > 0`),
    check('orders_total_price_positive', sql`${table.totalPrice} > 0`),
    index('orders_buyer_status_idx').on(table.buyerId, table.status),
    index('orders_farmer_status_idx').on(table.farmerId, table.status),
    index('orders_status_deadline_idx').on(table.status, table.paymentDeadlineAt),
  ]
)
