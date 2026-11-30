import 'server-only'

import { and, desc, eq, ilike, inArray, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  auditLogs,
  complaintAttachments,
  complaintMessages,
  complaints,
  farmerStores,
  orders,
  refunds,
  userProfiles,
} from '@/lib/db/schema'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import { createSignedPrivateReadUrl, isR2Configured } from '@/lib/server/storage/r2'
import type {
  AdminComplaintAttachment,
  AdminComplaintDetail,
  AdminComplaintItem,
  AdminComplaintMessage,
  AdminRefundItem,
} from '@/types/api/admin'
import type { AdminComplaintQueryDTO, UpdateAdminComplaintBodyDTO } from './admin.dto'

const buyers = alias(userProfiles, 'buyers')
const farmers = alias(userProfiles, 'farmers')

export async function listAdminComplaints(
  query: AdminComplaintQueryDTO = { limit: 20, offset: 0 }
): Promise<AdminComplaintItem[]> {
  const db = getDb()
  const conditions = []

  if (query.status && query.status !== 'all') {
    conditions.push(eq(complaints.status, query.status))
  }

  if (query.type) {
    conditions.push(eq(complaints.type, query.type))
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
      id: complaints.id,
      orderId: complaints.orderId,
      commodityName: orders.commodityNameSnapshot,
      buyerName: buyers.name,
      farmerName: farmers.name,
      storeName: farmerStores.storeName,
      type: complaints.type,
      status: complaints.status,
      description: complaints.description,
      resolutionNote: complaints.resolutionNote,
      orderTotalPrice: orders.totalPrice,
      orderQuantityKg: orders.quantityKg,
      pricePerKgSnapshot: orders.pricePerKgSnapshot,
      confirmedWeightKg: orders.confirmedWeightKg,
      createdAt: complaints.createdAt,
    })
    .from(complaints)
    .innerJoin(orders, eq(complaints.orderId, orders.id))
    .innerJoin(buyers, eq(complaints.buyerId, buyers.userId))
    .innerJoin(farmers, eq(complaints.farmerId, farmers.userId))
    .leftJoin(farmerStores, eq(complaints.farmerId, farmerStores.farmerId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(complaints.createdAt))

  const rows = await baseQuery.limit(query.limit ?? 20).offset(query.offset ?? 0)

  if (rows.length === 0) {
    return []
  }

  const complaintIds = rows.map((r) => r.id)

  const activeRefunds = await db
    .select({
      id: refunds.id,
      complaintId: refunds.complaintId,
      status: refunds.status,
      amountIdr: refunds.amountIdr,
    })
    .from(refunds)
    .where(inArray(refunds.complaintId, complaintIds))

  const refundMap = new Map<string, (typeof activeRefunds)[number]>()
  for (const ref of activeRefunds) {
    refundMap.set(ref.complaintId, ref)
  }

  return rows.map((row) => {
    const qty = Number(row.orderQuantityKg)
    const confirmed = row.confirmedWeightKg ? Number(row.confirmedWeightKg) : null
    const weightDiff = confirmed !== null && confirmed < qty ? qty - confirmed : 0
    const estimatedRefund = weightDiff > 0 ? Math.round(weightDiff * row.pricePerKgSnapshot) : 0

    const matchedRefund = refundMap.get(row.id)
    const hasActiveRefund = Boolean(matchedRefund)
    const requiresRefund =
      row.type === 'weight_discrepancy' ||
      hasActiveRefund ||
      (row.resolutionNote?.toLowerCase().includes('refund') ?? false)

    return {
      id: row.id,
      orderId: row.orderId,
      commodityName: row.commodityName,
      buyerName: row.buyerName,
      farmerName: row.farmerName,
      storeName: row.storeName || row.farmerName,
      type: row.type,
      status: row.status,
      description: row.description,
      resolutionNote: row.resolutionNote,
      orderTotalPrice: row.orderTotalPrice,
      orderQuantityKg: qty,
      confirmedWeightKg: confirmed,
      weightDifferenceKg: weightDiff > 0 ? Number(weightDiff.toFixed(3)) : undefined,
      estimatedRefundAmount: estimatedRefund > 0 ? estimatedRefund : undefined,
      requiresRefund,
      hasActiveRefund,
      refundStatus: matchedRefund ? matchedRefund.status : null,
      createdAt: row.createdAt.toISOString(),
    }
  })
}

export async function getAdminComplaintDetail(complaintId: string): Promise<AdminComplaintDetail> {
  const db = getDb()

  const rows = await db
    .select({
      id: complaints.id,
      orderId: complaints.orderId,
      commodityName: orders.commodityNameSnapshot,
      buyerName: buyers.name,
      farmerName: farmers.name,
      storeName: farmerStores.storeName,
      type: complaints.type,
      status: complaints.status,
      description: complaints.description,
      resolutionNote: complaints.resolutionNote,
      orderTotalPrice: orders.totalPrice,
      orderQuantityKg: orders.quantityKg,
      pricePerKgSnapshot: orders.pricePerKgSnapshot,
      confirmedWeightKg: orders.confirmedWeightKg,
      createdAt: complaints.createdAt,
    })
    .from(complaints)
    .innerJoin(orders, eq(complaints.orderId, orders.id))
    .innerJoin(buyers, eq(complaints.buyerId, buyers.userId))
    .innerJoin(farmers, eq(complaints.farmerId, farmers.userId))
    .leftJoin(farmerStores, eq(complaints.farmerId, farmerStores.farmerId))
    .where(eq(complaints.id, complaintId))
    .limit(1)

  const row = rows[0]
  if (!row) {
    throw new ApiError(404, 'Pengaduan tidak ditemukan', 'NOT_FOUND')
  }

  const [rawMessages, rawAttachments, rawRefunds] = await Promise.all([
    db
      .select({
        id: complaintMessages.id,
        senderRole: userProfiles.role,
        message: complaintMessages.message,
        createdAt: complaintMessages.createdAt,
        senderName: userProfiles.name,
      })
      .from(complaintMessages)
      .leftJoin(userProfiles, eq(complaintMessages.senderId, userProfiles.userId))
      .where(eq(complaintMessages.complaintId, complaintId))
      .orderBy(complaintMessages.createdAt),
    db
      .select({
        id: complaintAttachments.id,
        objectKey: complaintAttachments.objectKey,
        mimeType: complaintAttachments.mimeType,
        createdAt: complaintAttachments.createdAt,
      })
      .from(complaintAttachments)
      .where(eq(complaintAttachments.complaintId, complaintId))
      .orderBy(complaintAttachments.createdAt),
    db
      .select({
        id: refunds.id,
        complaintId: refunds.complaintId,
        orderId: refunds.orderId,
        referenceCode: refunds.referenceCode,
        amountIdr: refunds.amountIdr,
        reason: refunds.reason,
        status: refunds.status,
        refundMethod: refunds.refundMethod,
        processedByName: userProfiles.name,
        confirmedAt: refunds.confirmedAt,
        createdAt: refunds.createdAt,
      })
      .from(refunds)
      .leftJoin(userProfiles, eq(refunds.processedBy, userProfiles.userId))
      .where(eq(refunds.complaintId, complaintId))
      .orderBy(desc(refunds.createdAt)),
  ])

  const messages: AdminComplaintMessage[] = rawMessages.map((m) => ({
    id: m.id,
    senderRole:
      m.senderRole === 'admin' || m.senderRole === 'farmer' || m.senderRole === 'buyer'
        ? m.senderRole
        : 'buyer',
    senderName: m.senderName ?? 'Operator',
    message: m.message,
    createdAt: m.createdAt.toISOString(),
  }))

  const attachments: AdminComplaintAttachment[] = await Promise.all(
    rawAttachments.map(async (att) => {
      let resolvedUrl = att.objectKey
      if (isR2Configured() && !att.objectKey.startsWith('http')) {
        resolvedUrl = await createSignedPrivateReadUrl(att.objectKey, 120)
      }
      return {
        id: att.id,
        url: resolvedUrl,
        fileName: att.objectKey.split('/').pop() || 'lampiran',
        fileType: att.mimeType,
        createdAt: att.createdAt.toISOString(),
      }
    })
  )

  const refundItems: AdminRefundItem[] = rawRefunds.map((ref) => ({
    id: ref.id,
    complaintId: ref.complaintId,
    orderId: ref.orderId,
    commodityName: row.commodityName,
    buyerName: row.buyerName,
    referenceCode: ref.referenceCode,
    amountIdr: ref.amountIdr,
    reason: ref.reason,
    status: ref.status,
    refundMethod: ref.refundMethod,
    processedByName: ref.processedByName,
    confirmedAt: ref.confirmedAt ? ref.confirmedAt.toISOString() : null,
    createdAt: ref.createdAt.toISOString(),
  }))

  const qty = Number(row.orderQuantityKg)
  const confirmed = row.confirmedWeightKg ? Number(row.confirmedWeightKg) : null
  const weightDiff = confirmed !== null && confirmed < qty ? qty - confirmed : 0
  const estimatedRefund = weightDiff > 0 ? Math.round(weightDiff * row.pricePerKgSnapshot) : 0

  const hasActiveRefund = refundItems.length > 0
  const latestRefund = refundItems[0]

  return {
    id: row.id,
    orderId: row.orderId,
    commodityName: row.commodityName,
    buyerName: row.buyerName,
    farmerName: row.farmerName,
    storeName: row.storeName || row.farmerName,
    type: row.type,
    status: row.status,
    description: row.description,
    resolutionNote: row.resolutionNote,
    orderTotalPrice: row.orderTotalPrice,
    orderQuantityKg: qty,
    confirmedWeightKg: confirmed,
    weightDifferenceKg: weightDiff > 0 ? Number(weightDiff.toFixed(3)) : undefined,
    estimatedRefundAmount: estimatedRefund > 0 ? estimatedRefund : undefined,
    requiresRefund: row.type === 'weight_discrepancy' || hasActiveRefund,
    hasActiveRefund,
    refundStatus: latestRefund ? latestRefund.status : null,
    messages,
    attachments,
    refunds: refundItems,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function updateAdminComplaint(
  adminId: string,
  complaintId: string,
  body: UpdateAdminComplaintBodyDTO
): Promise<AdminComplaintDetail> {
  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: complaints.id,
        orderId: complaints.orderId,
        buyerId: complaints.buyerId,
        farmerId: complaints.farmerId,
        status: complaints.status,
      })
      .from(complaints)
      .where(eq(complaints.id, complaintId))
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Pengaduan tidak ditemukan', 'NOT_FOUND')
    }

    if (body.status === 'resolved' || body.status === 'closed') {
      const activeRefunds = await tx
        .select({ id: refunds.id, status: refunds.status })
        .from(refunds)
        .where(eq(refunds.complaintId, complaintId))

      const hasPendingOrProcessingRefund = activeRefunds.some(
        (r) => r.status === 'pending' || r.status === 'processing'
      )

      if (body.requiresRefund && hasPendingOrProcessingRefund) {
        throw new ApiError(
          400,
          'Pengaduan tidak dapat diselesaikan sebelum proses refund berstatus selesai (completed)',
          'REFUND_INCOMPLETE'
        )
      }

      if (body.requiresRefund && activeRefunds.length === 0) {
        throw new ApiError(
          400,
          'Kewajiban refund ditandai, silakan buat dan konfirmasi refund terlebih dahulu',
          'REFUND_REQUIRED'
        )
      }
    }

    await tx
      .update(complaints)
      .set({
        status: body.status,
        resolutionNote: body.resolutionNote,
        updatedAt: now,
      })
      .where(eq(complaints.id, complaintId))

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: 'admin:resolve_complaint',
      targetType: 'complaint',
      targetId: complaintId,
      beforeState: { status: existing.status },
      afterState: {
        status: body.status,
        resolutionNote: body.resolutionNote,
        requiresRefund: body.requiresRefund,
      },
    })

    await emitNotifications([
      {
        userId: existing.buyerId,
        eventKey: `complaint:status:${complaintId}:${body.status}:${now.getTime()}`,
        type: 'complaint_update',
        title: 'Status pengaduan diperbarui',
        message: `Pengaduan Anda kini berstatus ${body.status}. Catatan: ${body.resolutionNote}`,
        href: `/dashboard/pengaduan`,
      },
      {
        userId: existing.farmerId,
        eventKey: `complaint:farmer:status:${complaintId}:${body.status}:${now.getTime()}`,
        type: 'complaint_update',
        title: 'Status pengaduan pesanan diperbarui',
        message: `Pengaduan terkait pesanan berstatus ${body.status}. Catatan: ${body.resolutionNote}`,
        href: `/dashboard/pengaduan`,
      },
    ])
  })

  return getAdminComplaintDetail(complaintId)
}
