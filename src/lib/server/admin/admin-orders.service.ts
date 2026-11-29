import 'server-only'

import { aliasedTable, and, desc, eq, gte, ilike, inArray, lte, or } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { complaints, farmerStores, orders, paymentAttempts, userProfiles } from '@/lib/db/schema'
import type { AdminOrderDetail, AdminOrderItem, AdminOrderTimelineItem } from '@/types/api/admin'
import type { AdminOrderQueryDTO } from './admin.dto'

const buyers = aliasedTable(userProfiles, 'buyers')
const farmers = aliasedTable(userProfiles, 'farmers')

export async function listAdminOrders(
  query: Partial<AdminOrderQueryDTO> = {}
): Promise<AdminOrderItem[]> {
  const db = getDb()
  const conditions = []

  if (query.status && query.status !== 'all') {
    conditions.push(eq(orders.status, query.status))
  }

  if (query.farmerId) {
    conditions.push(eq(orders.farmerId, query.farmerId))
  }

  if (query.buyerId) {
    conditions.push(eq(orders.buyerId, query.buyerId))
  }

  if (query.dateFrom) {
    conditions.push(gte(orders.createdAt, new Date(query.dateFrom)))
  }

  if (query.dateTo) {
    conditions.push(lte(orders.createdAt, new Date(query.dateTo)))
  }

  if (query.query) {
    const searchPattern = `%${query.query}%`
    conditions.push(
      or(
        ilike(orders.commodityNameSnapshot, searchPattern),
        ilike(buyers.name, searchPattern),
        ilike(farmers.name, searchPattern),
        ilike(farmerStores.storeName, searchPattern)
      )
    )
  }

  const baseQuery = db
    .select({
      id: orders.id,
      commodityName: orders.commodityNameSnapshot,
      buyerName: buyers.name,
      farmerName: farmers.name,
      storeName: farmerStores.storeName,
      quantityKg: orders.quantityKg,
      pricePerKg: orders.pricePerKgSnapshot,
      totalPrice: orders.totalPrice,
      confirmedWeightKg: orders.confirmedWeightKg,
      status: orders.status,
      scheduleSlotSnapshot: orders.scheduleSlotSnapshot,
      proposedScheduleSlot: orders.proposedScheduleSlot,
      scheduleProposalStatus: orders.scheduleProposalStatus,
      paymentDeadlineAt: orders.paymentDeadlineAt,
      receiptConfirmedAt: orders.receiptConfirmedAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(buyers, eq(orders.buyerId, buyers.userId))
    .innerJoin(farmers, eq(orders.farmerId, farmers.userId))
    .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))

  const rows = await baseQuery.limit(query.limit ?? 20).offset(query.offset ?? 0)

  if (rows.length === 0) {
    return []
  }

  const orderIds = rows.map((r) => r.id)

  const [activeComplaints, anomalyPayments] = await Promise.all([
    db
      .select({ orderId: complaints.orderId })
      .from(complaints)
      .where(inArray(complaints.orderId, orderIds)),
    db
      .select({ orderId: paymentAttempts.orderId })
      .from(paymentAttempts)
      .where(and(inArray(paymentAttempts.orderId, orderIds), eq(paymentAttempts.isAnomaly, true))),
  ])

  const disputeOrderSet = new Set(activeComplaints.map((c) => c.orderId))
  const anomalyOrderSet = new Set(anomalyPayments.map((p) => p.orderId))

  const items: AdminOrderItem[] = rows.map((row) => {
    const slot = row.scheduleSlotSnapshot
    const scheduleDate = slot?.date ?? '-'
    const scheduleSlot = slot ? `${slot.startTime} - ${slot.endTime}` : '-'
    const proposed = row.proposedScheduleSlot
      ? `${row.proposedScheduleSlot.date} (${row.proposedScheduleSlot.startTime} - ${row.proposedScheduleSlot.endTime})`
      : null

    const hasDispute = disputeOrderSet.has(row.id) || row.status === 'disputed'
    const hasAnomaly = anomalyOrderSet.has(row.id)

    return {
      id: row.id,
      commodityName: row.commodityName,
      buyerName: row.buyerName,
      farmerName: row.farmerName,
      storeName: row.storeName || row.farmerName,
      quantityKg: Number(row.quantityKg),
      pricePerKg: row.pricePerKg,
      totalPrice: row.totalPrice,
      confirmedWeightKg: row.confirmedWeightKg ? Number(row.confirmedWeightKg) : null,
      status: row.status,
      scheduleDate,
      scheduleSlot,
      proposedScheduleSlot: proposed,
      scheduleProposalStatus: row.scheduleProposalStatus,
      hasDispute,
      hasAnomaly,
      paymentDeadlineAt: row.paymentDeadlineAt.toISOString(),
      receiptConfirmedAt: row.receiptConfirmedAt ? row.receiptConfirmedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    }
  })

  if (query.anomalyOnly) {
    return items.filter((item) => item.hasAnomaly || item.hasDispute)
  }

  return items
}

export async function getAdminOrderDetail(orderId: string): Promise<AdminOrderDetail> {
  const db = getDb()

  const rows = await db
    .select({
      id: orders.id,
      commodityName: orders.commodityNameSnapshot,
      buyerName: buyers.name,
      farmerName: farmers.name,
      storeName: farmerStores.storeName,
      quantityKg: orders.quantityKg,
      pricePerKg: orders.pricePerKgSnapshot,
      totalPrice: orders.totalPrice,
      confirmedWeightKg: orders.confirmedWeightKg,
      status: orders.status,
      scheduleSlotSnapshot: orders.scheduleSlotSnapshot,
      proposedScheduleSlot: orders.proposedScheduleSlot,
      scheduleProposalStatus: orders.scheduleProposalStatus,
      paymentDeadlineAt: orders.paymentDeadlineAt,
      receiptConfirmedAt: orders.receiptConfirmedAt,
      contactName: orders.contactName,
      contactPhone: orders.contactPhone,
      notes: orders.notes,
      pickupAddressSnapshot: orders.pickupAddressSnapshot,
      weightDiscrepancyNote: orders.weightDiscrepancyNote,
      restockDecision: orders.restockDecision,
      restockNote: orders.restockNote,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(buyers, eq(orders.buyerId, buyers.userId))
    .innerJoin(farmers, eq(orders.farmerId, farmers.userId))
    .leftJoin(farmerStores, eq(orders.farmerId, farmerStores.farmerId))
    .where(eq(orders.id, orderId))
    .limit(1)

  const row = rows[0]
  if (!row) {
    throw new ApiError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND')
  }

  const [orderComplaints, payments] = await Promise.all([
    db
      .select({
        id: complaints.id,
        type: complaints.type,
        status: complaints.status,
        description: complaints.description,
        createdAt: complaints.createdAt,
      })
      .from(complaints)
      .where(eq(complaints.orderId, orderId))
      .orderBy(desc(complaints.createdAt)),
    db
      .select({
        id: paymentAttempts.id,
        providerOrderId: paymentAttempts.providerOrderId,
        amount: paymentAttempts.amount,
        status: paymentAttempts.status,
        method: paymentAttempts.method,
        createdAt: paymentAttempts.createdAt,
      })
      .from(paymentAttempts)
      .where(eq(paymentAttempts.orderId, orderId))
      .orderBy(desc(paymentAttempts.createdAt)),
  ])

  const slot = row.scheduleSlotSnapshot
  const scheduleDate = slot?.date ?? '-'
  const scheduleSlot = slot ? `${slot.startTime} - ${slot.endTime}` : '-'
  const proposed = row.proposedScheduleSlot
    ? `${row.proposedScheduleSlot.date} (${row.proposedScheduleSlot.startTime} - ${row.proposedScheduleSlot.endTime})`
    : null

  const isCompleted = row.status === 'completed'
  const isCancelled = row.status === 'cancelled'
  const isPaid = row.status !== 'pending_payment' && row.status !== 'cancelled'

  const timeline: AdminOrderTimelineItem[] = [
    {
      id: 'step-created',
      title: 'Pesanan Dibuat',
      description: `Pesanan dibuat oleh ${row.buyerName}`,
      timestamp: row.createdAt.toISOString(),
      status: 'completed',
    },
    {
      id: 'step-payment',
      title: 'Status Pembayaran',
      description: isPaid
        ? 'Pembayaran berhasil diverifikasi sistem'
        : isCancelled
          ? 'Batas waktu pembayaran kedaluwarsa'
          : `Menunggu pelunasan hingga ${row.paymentDeadlineAt.toLocaleString('id-ID')}`,
      timestamp:
        isPaid && payments[0]
          ? payments[0].createdAt.toISOString()
          : row.paymentDeadlineAt.toISOString(),
      status: isPaid ? 'completed' : isCancelled ? 'completed' : 'current',
    },
    {
      id: 'step-schedule',
      title: 'Jadwal Pengambilan',
      description: `Jadwal: ${scheduleDate} (${scheduleSlot})`,
      timestamp: row.createdAt.toISOString(),
      status:
        row.status === 'ready_for_pickup' || isCompleted
          ? 'completed'
          : row.status === 'processing'
            ? 'current'
            : 'pending',
    },
    {
      id: 'step-fulfillment',
      title: 'Konfirmasi Serah Terima',
      description: isCompleted
        ? `Selesai dengan bobot timbang ${row.confirmedWeightKg ?? row.quantityKg} kg`
        : 'Menunggu proses timbang dan penerimaan komoditas',
      timestamp: row.receiptConfirmedAt
        ? row.receiptConfirmedAt.toISOString()
        : row.createdAt.toISOString(),
      status: isCompleted ? 'completed' : 'pending',
    },
  ]

  if (orderComplaints.length > 0) {
    timeline.push({
      id: 'step-complaint',
      title: 'Pengaduan Terbuka',
      description: `Terdapat ${orderComplaints.length} pengaduan terkait pesanan ini`,
      timestamp: orderComplaints[0]?.createdAt.toISOString() ?? row.createdAt.toISOString(),
      status: 'current',
    })
  }

  return {
    id: row.id,
    commodityName: row.commodityName,
    buyerName: row.buyerName,
    farmerName: row.farmerName,
    storeName: row.storeName || row.farmerName,
    quantityKg: Number(row.quantityKg),
    pricePerKg: row.pricePerKg,
    totalPrice: row.totalPrice,
    confirmedWeightKg: row.confirmedWeightKg ? Number(row.confirmedWeightKg) : null,
    status: row.status,
    scheduleDate,
    scheduleSlot,
    proposedScheduleSlot: proposed,
    scheduleProposalStatus: row.scheduleProposalStatus,
    hasDispute: orderComplaints.length > 0 || row.status === 'disputed',
    hasAnomaly: payments.some((p) => p.status === 'anomaly'),
    paymentDeadlineAt: row.paymentDeadlineAt.toISOString(),
    receiptConfirmedAt: row.receiptConfirmedAt ? row.receiptConfirmedAt.toISOString() : null,
    contactName: row.contactName,
    contactPhone: row.contactPhone,
    notes: row.notes,
    pickupAddressSnapshot: row.pickupAddressSnapshot,
    weightDiscrepancyNote: row.weightDiscrepancyNote,
    restockDecision: row.restockDecision,
    restockNote: row.restockNote,
    timeline,
    complaints: orderComplaints.map((c) => ({
      id: c.id,
      type: c.type,
      status: c.status,
      description: c.description,
      createdAt: c.createdAt.toISOString(),
    })),
    paymentAttempts: payments.map((p) => ({
      id: p.id,
      providerOrderId: p.providerOrderId,
      amount: p.amount,
      status: p.status,
      method: p.method,
      createdAt: p.createdAt.toISOString(),
    })),
    createdAt: row.createdAt.toISOString(),
  }
}
