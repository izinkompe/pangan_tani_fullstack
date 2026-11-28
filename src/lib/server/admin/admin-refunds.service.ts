import 'server-only'

import { randomBytes } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { logger } from '@/lib/logger'
import {
  auditLogs,
  complaints,
  orders,
  paymentAttempts,
  refunds,
  userProfiles,
} from '@/lib/db/schema'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import type { AdminRefundItem } from '@/types/api/admin'
import type { ConfirmAdminRefundBodyDTO, CreateAdminRefundBodyDTO } from './admin.dto'

const buyers = alias(userProfiles, 'buyers')
const admins = alias(userProfiles, 'admins')

export async function listAdminRefunds(limit = 100): Promise<AdminRefundItem[]> {
  const db = getDb()

  const rows = await db
    .select({
      id: refunds.id,
      complaintId: refunds.complaintId,
      orderId: refunds.orderId,
      commodityName: orders.commodityNameSnapshot,
      buyerName: buyers.name,
      referenceCode: refunds.referenceCode,
      amountIdr: refunds.amountIdr,
      reason: refunds.reason,
      status: refunds.status,
      refundMethod: refunds.refundMethod,
      processedByName: admins.name,
      confirmedAt: refunds.confirmedAt,
      createdAt: refunds.createdAt,
    })
    .from(refunds)
    .innerJoin(orders, eq(refunds.orderId, orders.id))
    .innerJoin(buyers, eq(orders.buyerId, buyers.userId))
    .leftJoin(admins, eq(refunds.processedBy, admins.userId))
    .orderBy(desc(refunds.createdAt))
    .limit(limit)

  return rows.map((r) => ({
    id: r.id,
    complaintId: r.complaintId,
    orderId: r.orderId,
    commodityName: r.commodityName,
    buyerName: r.buyerName,
    referenceCode: r.referenceCode,
    amountIdr: r.amountIdr,
    reason: r.reason,
    status: r.status,
    refundMethod: r.refundMethod,
    processedByName: r.processedByName,
    confirmedAt: r.confirmedAt ? r.confirmedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }))
}

async function getAdminRefundById(refundId: string): Promise<AdminRefundItem | null> {
  const db = getDb()
  const [row] = await db
    .select({
      id: refunds.id,
      complaintId: refunds.complaintId,
      orderId: refunds.orderId,
      commodityName: orders.commodityNameSnapshot,
      buyerName: buyers.name,
      referenceCode: refunds.referenceCode,
      amountIdr: refunds.amountIdr,
      reason: refunds.reason,
      status: refunds.status,
      refundMethod: refunds.refundMethod,
      processedByName: admins.name,
      confirmedAt: refunds.confirmedAt,
      createdAt: refunds.createdAt,
    })
    .from(refunds)
    .innerJoin(orders, eq(refunds.orderId, orders.id))
    .innerJoin(buyers, eq(orders.buyerId, buyers.userId))
    .leftJoin(admins, eq(refunds.processedBy, admins.userId))
    .where(eq(refunds.id, refundId))
    .limit(1)

  if (!row) return null

  return {
    id: row.id,
    complaintId: row.complaintId,
    orderId: row.orderId,
    commodityName: row.commodityName,
    buyerName: row.buyerName,
    referenceCode: row.referenceCode,
    amountIdr: row.amountIdr,
    reason: row.reason,
    status: row.status,
    refundMethod: row.refundMethod,
    processedByName: row.processedByName,
    confirmedAt: row.confirmedAt ? row.confirmedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function createAdminRefund(
  adminId: string,
  body: CreateAdminRefundBodyDTO
): Promise<AdminRefundItem> {
  const db = getDb()
  const now = new Date()

  const createdId = await db.transaction(async (tx) => {
    const [complaint] = await tx
      .select({
        id: complaints.id,
        orderId: complaints.orderId,
        buyerId: complaints.buyerId,
      })
      .from(complaints)
      .where(eq(complaints.id, body.complaintId))
      .limit(1)

    if (!complaint) {
      throw new ApiError(404, 'Pengaduan tidak ditemukan', 'NOT_FOUND')
    }

    const [order] = await tx
      .select({
        id: orders.id,
        totalPrice: orders.totalPrice,
        status: orders.status,
      })
      .from(orders)
      .where(eq(orders.id, complaint.orderId))
      .limit(1)

    if (!order) {
      throw new ApiError(404, 'Pesanan tidak ditemukan', 'NOT_FOUND')
    }

    const existingRefunds = await tx
      .select({
        id: refunds.id,
        status: refunds.status,
        amountIdr: refunds.amountIdr,
      })
      .from(refunds)
      .where(eq(refunds.orderId, order.id))

    const activeConflict = existingRefunds.find(
      (r) => r.status === 'pending' || r.status === 'processing'
    )
    if (activeConflict) {
      throw new ApiError(
        409,
        'Sudah ada proses refund yang sedang berjalan untuk transaksi ini',
        'REFUND_CONFLICT'
      )
    }

    const cumulativeRefundAmount = existingRefunds
      .filter((r) => r.status === 'completed')
      .reduce((acc, curr) => acc + curr.amountIdr, 0)

    if (cumulativeRefundAmount + body.amountIdr > order.totalPrice) {
      throw new ApiError(
        400,
        `Total refund (Rp ${(cumulativeRefundAmount + body.amountIdr).toLocaleString('id-ID')}) melebihi nilai transaksi pesanan (Rp ${order.totalPrice.toLocaleString('id-ID')})`,
        'REFUND_LIMIT_EXCEEDED'
      )
    }

    const [latestPayment] = await tx
      .select({ id: paymentAttempts.id })
      .from(paymentAttempts)
      .where(and(eq(paymentAttempts.orderId, order.id), eq(paymentAttempts.status, 'paid')))
      .orderBy(desc(paymentAttempts.createdAt))
      .limit(1)

    const randomSuffix = randomBytes(3).toString('hex').toUpperCase()
    const referenceCode = `REF-${Date.now().toString(36).toUpperCase()}-${randomSuffix}`

    const [newRefund] = await tx
      .insert(refunds)
      .values({
        complaintId: complaint.id,
        orderId: order.id,
        paymentAttemptId: latestPayment?.id ?? null,
        referenceCode,
        amountIdr: body.amountIdr,
        reason: body.reason,
        status: 'pending',
        refundMethod: body.refundMethod,
        processedBy: adminId,
      })
      .returning({ id: refunds.id })

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: 'admin:create_refund',
      targetType: 'refund',
      targetId: newRefund.id,
      afterState: {
        complaintId: complaint.id,
        orderId: order.id,
        amountIdr: body.amountIdr,
        referenceCode,
      },
    })

    return {
      refundId: newRefund.id,
      buyerId: complaint.buyerId,
    }
  })

  await emitNotifications([
    {
      userId: createdId.buyerId,
      eventKey: `refund:created:${createdId.refundId}:${now.getTime()}`,
      type: 'complaint_update',
      title: 'Pengajuan pengembalian dana (refund) diproses',
      message: `Admin telah membuat entri refund sebesar Rp ${body.amountIdr.toLocaleString('id-ID')}.`,
      href: '/akun/pengaduan',
    },
  ])

  logger.info(
    {
      event: 'admin_refund_created',
      adminId,
      refundId: createdId.refundId,
      amountIdr: body.amountIdr,
      refundMethod: body.refundMethod,
    },
    'Entri refund admin dibuat'
  )

  const found = await getAdminRefundById(createdId.refundId)
  if (!found) {
    throw new ApiError(500, 'Gagal mengambil data refund yang dibuat', 'SERVER_ERROR')
  }
  return found
}

export async function confirmAdminRefund(
  adminId: string,
  refundId: string,
  body: ConfirmAdminRefundBodyDTO = {}
): Promise<AdminRefundItem> {
  const db = getDb()
  const now = new Date()

  const outcome = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: refunds.id,
        status: refunds.status,
        amountIdr: refunds.amountIdr,
        orderId: refunds.orderId,
      })
      .from(refunds)
      .where(eq(refunds.id, refundId))
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Refund tidak ditemukan', 'NOT_FOUND')
    }

    if (existing.status === 'completed') {
      throw new ApiError(400, 'Refund ini sudah terkonfirmasi selesai', 'ALREADY_COMPLETED')
    }

    const [order] = await tx
      .select({ buyerId: orders.buyerId })
      .from(orders)
      .where(eq(orders.id, existing.orderId))
      .limit(1)

    await tx
      .update(refunds)
      .set({
        status: 'completed',
        confirmedAt: now,
        processedBy: adminId,
        updatedAt: now,
      })
      .where(eq(refunds.id, refundId))

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: 'admin:confirm_refund',
      targetType: 'refund',
      targetId: refundId,
      beforeState: { status: existing.status },
      afterState: {
        status: 'completed',
        confirmedAt: now.toISOString(),
        note: body.note ?? null,
      },
    })

    return {
      buyerId: order?.buyerId ?? null,
      amountIdr: existing.amountIdr,
    }
  })

  if (outcome.buyerId) {
    await emitNotifications([
      {
        userId: outcome.buyerId,
        eventKey: `refund:confirmed:${refundId}:${now.getTime()}`,
        type: 'complaint_update',
        title: 'Pengembalian dana (refund) berhasil diselesaikan',
        message: `Dana refund sebesar Rp ${outcome.amountIdr.toLocaleString('id-ID')} telah berhasil dikonfirmasi.`,
        href: '/akun/pengaduan',
      },
    ])
  }

  logger.info(
    {
      event: 'admin_refund_confirmed',
      adminId,
      refundId,
      amountIdr: outcome.amountIdr,
    },
    'Refund admin dikonfirmasi selesai'
  )

  const found = await getAdminRefundById(refundId)
  if (!found) {
    throw new ApiError(500, 'Gagal mengambil data refund yang dikonfirmasi', 'SERVER_ERROR')
  }
  return found
}
