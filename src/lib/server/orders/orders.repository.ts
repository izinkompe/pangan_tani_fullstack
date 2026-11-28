import 'server-only'
import { and, desc, eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { orders } from '@/lib/db/schema'
import type { OrderListQueryDTO, OwnerOrderDTO } from './orders.dto'

const ORDER_SELECT = {
  id: orders.id,
  offerId: orders.offerId,
  buyerId: orders.buyerId,
  farmerId: orders.farmerId,
  status: orders.status,
  commodityNameSnapshot: orders.commodityNameSnapshot,
  pricePerKgSnapshot: orders.pricePerKgSnapshot,
  quantityKg: orders.quantityKg,
  totalPrice: orders.totalPrice,
  confirmedWeightKg: orders.confirmedWeightKg,
  weightDiscrepancyNote: orders.weightDiscrepancyNote,
  scheduleSlotSnapshot: orders.scheduleSlotSnapshot,
  proposedScheduleSlot: orders.proposedScheduleSlot,
  scheduleProposalStatus: orders.scheduleProposalStatus,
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
  status: OwnerOrderDTO['status']
  commodityNameSnapshot: string
  pricePerKgSnapshot: number
  quantityKg: string
  totalPrice: number
  confirmedWeightKg: string | null
  weightDiscrepancyNote: string | null
  scheduleSlotSnapshot: OwnerOrderDTO['scheduleSlot']
  proposedScheduleSlot: OwnerOrderDTO['proposedScheduleSlot']
  scheduleProposalStatus: OwnerOrderDTO['scheduleProposalStatus']
  bankAccountSnapshot: OwnerOrderDTO['bankAccount']
  pickupAddressSnapshot: string
  buyerAddressSnapshot: OwnerOrderDTO['buyerAddress']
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
    status: row.status,
    commodityName: row.commodityNameSnapshot,
    pricePerKg: row.pricePerKgSnapshot,
    quantityKg: Number(row.quantityKg),
    totalPrice: row.totalPrice,
    confirmedWeightKg: row.confirmedWeightKg !== null ? Number(row.confirmedWeightKg) : null,
    weightDiscrepancyNote: row.weightDiscrepancyNote,
    scheduleSlot: row.scheduleSlotSnapshot,
    proposedScheduleSlot: row.proposedScheduleSlot,
    scheduleProposalStatus: row.scheduleProposalStatus,
    bankAccount: row.bankAccountSnapshot,
    pickupAddress: row.pickupAddressSnapshot,
    buyerAddress: row.buyerAddressSnapshot,
    contactName: row.contactName,
    contactPhone: row.contactPhone,
    notes: row.notes,
    paymentDeadlineAt: row.paymentDeadlineAt.toISOString(),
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

  const rows = await db
    .select(ORDER_SELECT)
    .from(orders)
    .where(and(...conditions))
    .orderBy(desc(orders.createdAt))

  return rows.map(toOwnerOrderDTO)
}

export async function findOrderById(orderId: string): Promise<OwnerOrderDTO | null> {
  const db = getDb()
  const rows = await db.select(ORDER_SELECT).from(orders).where(eq(orders.id, orderId)).limit(1)
  return rows[0] ? toOwnerOrderDTO(rows[0]) : null
}
