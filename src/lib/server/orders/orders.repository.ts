import 'server-only'
import { and, desc, eq, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { offers, orders, userProfiles } from '@/lib/db/schema'
import type { OrderListQueryDTO, OwnerOrderDTO } from './orders.dto'

const ORDER_SELECT = {
  id: orders.id,
  offerId: orders.offerId,
  buyerId: orders.buyerId,
  farmerId: orders.farmerId,
  farmerName: userProfiles.name,
  farmId: offers.farmId,
  latitude: offers.latitude,
  longitude: offers.longitude,
  status: orders.status,
  commodityNameSnapshot: orders.commodityNameSnapshot,
  pricePerKgSnapshot: orders.pricePerKgSnapshot,
  quantityKg: orders.quantityKg,
  totalPrice: orders.totalPrice,
  confirmedWeightKg: orders.confirmedWeightKg,
  receiptConfirmedAt: orders.receiptConfirmedAt,
  weightDiscrepancyNote: orders.weightDiscrepancyNote,
  restockDecision: orders.restockDecision,
  restockDecidedAt: orders.restockDecidedAt,
  restockNote: orders.restockNote,
  scheduleSlotSnapshot: orders.scheduleSlotSnapshot,
  proposedScheduleSlot: orders.proposedScheduleSlot,
  scheduleProposalStatus: orders.scheduleProposalStatus,
  scheduleProposalNote: orders.scheduleProposalNote,
  bankAccountSnapshot: orders.bankAccountSnapshot,
  pickupAddressSnapshot: orders.pickupAddressSnapshot,
  buyerAddressSnapshot: orders.buyerAddressSnapshot,
  contactName: orders.contactName,
  contactPhone: orders.contactPhone,
  notes: orders.notes,
  paymentDeadlineAt: orders.paymentDeadlineAt,
  createdAt: orders.createdAt,
  updatedAt: orders.updatedAt,
}

type OrderRow = {
  id: string
  offerId: string
  buyerId: string
  farmerId: string
  farmerName: string | null
  farmId: string | null
  latitude: number | null
  longitude: number | null
  status: OwnerOrderDTO['status']
  commodityNameSnapshot: string
  pricePerKgSnapshot: number
  quantityKg: string
  totalPrice: number
  confirmedWeightKg: string | null
  receiptConfirmedAt: Date | null
  weightDiscrepancyNote: string | null
  restockDecision: 'restocked' | 'discarded' | null
  restockDecidedAt: Date | null
  restockNote: string | null
  scheduleSlotSnapshot: OwnerOrderDTO['scheduleSlot']
  proposedScheduleSlot: OwnerOrderDTO['proposedScheduleSlot'] | null
  scheduleProposalStatus: 'none' | 'pending' | 'accepted' | 'rejected'
  scheduleProposalNote: string | null
  bankAccountSnapshot: OwnerOrderDTO['bankAccount']
  pickupAddressSnapshot: string
  buyerAddressSnapshot: OwnerOrderDTO['buyerAddress'] | null
  contactName: string | null
  contactPhone: string | null
  notes: string | null
  paymentDeadlineAt: Date
  createdAt: Date
  updatedAt: Date
}

export function toOwnerOrderDTO(row: OrderRow): OwnerOrderDTO {
  return {
    id: row.id,
    offerId: row.offerId,
    buyerId: row.buyerId,
    farmerId: row.farmerId,
    farmerName: row.farmerName ?? undefined,
    farmId: row.farmId ?? undefined,
    status: row.status,
    commodityName: row.commodityNameSnapshot,
    pricePerKg: row.pricePerKgSnapshot,
    quantityKg: Number(row.quantityKg),
    totalPrice: row.totalPrice,
    confirmedWeightKg: row.confirmedWeightKg !== null ? Number(row.confirmedWeightKg) : undefined,
    receiptConfirmedAt: row.receiptConfirmedAt ? row.receiptConfirmedAt.toISOString() : undefined,
    weightDiscrepancyNote: row.weightDiscrepancyNote ?? undefined,
    restockDecision: row.restockDecision ?? undefined,
    restockDecidedAt: row.restockDecidedAt ? row.restockDecidedAt.toISOString() : undefined,
    restockNote: row.restockNote ?? undefined,
    scheduleSlot: row.scheduleSlotSnapshot,
    proposedScheduleSlot: row.proposedScheduleSlot ?? undefined,
    scheduleProposalStatus:
      row.scheduleProposalStatus === 'none' ? undefined : row.scheduleProposalStatus,
    scheduleProposalNote: row.scheduleProposalNote ?? undefined,
    pickupLocation: {
      address: row.pickupAddressSnapshot,
      latitude: row.latitude ?? 0,
      longitude: row.longitude ?? 0,
    },
    bankAccount: row.bankAccountSnapshot,
    buyerAddress: row.buyerAddressSnapshot ?? undefined,
    buyerContactName: row.contactName ?? undefined,
    buyerContactPhone: row.contactPhone ?? undefined,
    notes: row.notes ?? undefined,
    paymentDeadline: row.paymentDeadlineAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function findOrdersByActor(
  userId: string,
  role: 'buyer' | 'farmer',
  query: OrderListQueryDTO
): Promise<OwnerOrderDTO[]> {
  const db = getDb()
  const ownerFilter = role === 'farmer' ? eq(orders.farmerId, userId) : eq(orders.buyerId, userId)
  const conditions = [ownerFilter]
  if (query.status) {
    conditions.push(eq(orders.status, query.status))
  }
  if (query.farmId) {
    conditions.push(eq(offers.farmId, query.farmId))
  }
  if (query.date) {
    conditions.push(sql`${orders.scheduleSlotSnapshot}->>'date' = ${query.date}`)
  }

  const baseQuery = db
    .select(ORDER_SELECT)
    .from(orders)
    .leftJoin(offers, eq(orders.offerId, offers.id))
    .leftJoin(userProfiles, eq(orders.farmerId, userProfiles.userId))
    .where(and(...conditions))
    .orderBy(desc(orders.createdAt))

  const rows =
    query.limit !== undefined
      ? await baseQuery.limit(query.limit).offset(query.offset ?? 0)
      : await baseQuery

  return rows.map(toOwnerOrderDTO)
}

export async function findOrderById(orderId: string): Promise<OwnerOrderDTO | null> {
  const db = getDb()
  const rows = await db
    .select(ORDER_SELECT)
    .from(orders)
    .leftJoin(offers, eq(orders.offerId, offers.id))
    .leftJoin(userProfiles, eq(orders.farmerId, userProfiles.userId))
    .where(eq(orders.id, orderId))
    .limit(1)
  return rows[0] ? toOwnerOrderDTO(rows[0]) : null
}
