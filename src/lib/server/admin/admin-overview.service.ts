import 'server-only'
import { desc, eq, inArray, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  auditLogs,
  complaints,
  farmerVerifications,
  offers,
  orders,
  payments,
  userProfiles,
} from '@/lib/db/schema'
import { isMidtransConfigured } from '@/lib/server/payments/midtrans-client'
import { isR2Configured } from '@/lib/server/storage/r2'
import type {
  AdminActivityFeedItem,
  AdminOverview,
  AdminPriorityQueueItem,
} from '@/types/api/admin'

function computeAgeHours(createdAt: Date, nowMs: number): number {
  const diffMs = Math.max(0, nowMs - createdAt.getTime())
  return Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10
}

function formatAuditSummary(action: string, targetType: string): string {
  const map: Record<string, string> = {
    'admin:verification_approved': 'Menyetujui verifikasi petani',
    'admin:verification_revision_needed': 'Meminta revisi berkas petani',
    'admin:verification_rejected': 'Menolak pengajuan verifikasi petani',
    'admin:verification_under_review': 'Menandai pengajuan sedang ditinjau',
    'admin:view_farmer_documents': 'Membuka pratinjau dokumen verifikasi petani',
    'admin:moderate_offer': 'Memperbarui status moderasi penawaran',
    'admin:verify_farmer': 'Memperbarui status verifikasi petani',
    'admin:unverify_farmer': 'Mencabut verifikasi petani',
  }
  return map[action] ?? `Aksi ${action} pada ${targetType}`
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const db = getDb()
  const now = new Date()
  const nowMs = now.getTime()

  const [
    orderSummary,
    verifiedFarmersRow,
    verificationCounts,
    pendingPaymentRow,
    openComplaintRow,
    pendingVerificationRows,
    openComplaintRows,
    auditRows,
  ] = await Promise.all([
    db
      .select({
        completedOrders: sql<number>`count(*) filter (where ${orders.status} = 'completed')::int`,
        activeOrders: sql<number>`count(*) filter (where ${orders.status} in ('pending_payment', 'payment_submitted', 'processing', 'ready_for_pickup', 'disputed'))::int`,
        rescuedKg: sql<string>`coalesce(sum(${orders.confirmedWeightKg}) filter (where ${orders.status} = 'completed'), 0)::text`,
      })
      .from(orders),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(userProfiles)
      .where(eq(userProfiles.isVerifiedFarmer, true)),
    db
      .select({
        pending: sql<number>`count(*) filter (where ${farmerVerifications.status} in ('pending', 'under_review'))::int`,
        revisionNeeded: sql<number>`count(*) filter (where ${farmerVerifications.status} = 'revision_needed')::int`,
      })
      .from(farmerVerifications),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(payments)
      .where(inArray(payments.status, ['pending', 'under_review'])),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(complaints)
      .where(inArray(complaints.status, ['open', 'in_investigation'])),
    db
      .select({
        id: farmerVerifications.farmerId,
        status: farmerVerifications.status,
        createdAt: farmerVerifications.createdAt,
        farmerName: userProfiles.name,
        organization: userProfiles.organization,
      })
      .from(farmerVerifications)
      .innerJoin(userProfiles, eq(farmerVerifications.farmerId, userProfiles.userId))
      .where(inArray(farmerVerifications.status, ['pending', 'under_review', 'revision_needed']))
      .orderBy(farmerVerifications.createdAt)
      .limit(6),
    db
      .select({
        id: complaints.id,
        type: complaints.type,
        status: complaints.status,
        createdAt: complaints.createdAt,
        commodityName: offers.commodityName,
        buyerName: userProfiles.name,
      })
      .from(complaints)
      .innerJoin(orders, eq(complaints.orderId, orders.id))
      .innerJoin(offers, eq(orders.offerId, offers.id))
      .innerJoin(userProfiles, eq(complaints.buyerId, userProfiles.userId))
      .where(inArray(complaints.status, ['open', 'in_investigation']))
      .orderBy(complaints.createdAt)
      .limit(6),
    db
      .select({
        id: auditLogs.id,
        actorName: userProfiles.name,
        action: auditLogs.action,
        targetType: auditLogs.targetType,
        targetId: auditLogs.targetId,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(userProfiles, eq(auditLogs.actorId, userProfiles.userId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(8),
  ])

  const rescuedKg = Number(orderSummary[0]?.rescuedKg ?? 0)

  const priorityQueue: AdminPriorityQueueItem[] = [
    ...pendingVerificationRows.map((row) => ({
      id: `ver-${row.id}`,
      kind: 'verification' as const,
      title: row.organization || row.farmerName,
      subtitle: `Pengajuan verifikasi oleh ${row.farmerName}`,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      ageHours: computeAgeHours(row.createdAt, nowMs),
      href: `/dashboard/admin/verifikasi?status=${row.status}`,
    })),
    ...openComplaintRows.map((row) => ({
      id: `cmp-${row.id}`,
      kind: 'complaint' as const,
      title: `Pengaduan ${row.type.replace(/_/g, ' ')}`,
      subtitle: `${row.commodityName} oleh ${row.buyerName}`,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      ageHours: computeAgeHours(row.createdAt, nowMs),
      href: '/dashboard/admin/pengaduan',
    })),
  ]
    .sort((a, b) => b.ageHours - a.ageHours)
    .slice(0, 8)

  const activityFeed: AdminActivityFeedItem[] = auditRows.map((row) => ({
    id: row.id,
    actorName: row.actorName ?? 'Operator',
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    summary: formatAuditSummary(row.action, row.targetType),
    createdAt: row.createdAt.toISOString(),
  }))

  const r2Ready = isR2Configured()
  const midtransReady = isMidtransConfigured()
  const gatewayStatus =
    r2Ready && midtransReady ? 'connected' : r2Ready || midtransReady ? 'degraded' : 'unconfigured'
  const gatewayMessage =
    r2Ready && midtransReady
      ? 'Koneksi database aktif, Midtrans Snap siap, dan bucket privat R2 terkonfigurasi.'
      : r2Ready
        ? 'Koneksi database dan R2 aktif; kunci gateway Midtrans belum dikonfigurasi.'
        : midtransReady
          ? 'Koneksi database dan Midtrans aktif; konfigurasi R2 belum lengkap pada lingkungan ini.'
          : 'Koneksi database aktif; konfigurasi R2 dan Midtrans belum lengkap pada lingkungan ini.'

  return {
    kpis: {
      totalRescuedFoodKg: rescuedKg,
      totalDistributedWeightKg: rescuedKg,
      totalCompletedTransactions: orderSummary[0]?.completedOrders ?? 0,
      verifiedFarmersCount: verifiedFarmersRow[0]?.count ?? 0,
      pendingVerificationsCount: verificationCounts[0]?.pending ?? 0,
      revisionNeededCount: verificationCounts[0]?.revisionNeeded ?? 0,
      pendingPaymentsCount: pendingPaymentRow[0]?.count ?? 0,
      activeOrdersCount: orderSummary[0]?.activeOrders ?? 0,
      openComplaintsCount: openComplaintRow[0]?.count ?? 0,
    },
    priorityQueue,
    gatewayHealth: {
      provider: 'Midtrans Snap & Penyimpanan R2',
      status: gatewayStatus,
      lastCheckedAt: now.toISOString(),
      message: gatewayMessage,
    },
    activityFeed,
  }
}
