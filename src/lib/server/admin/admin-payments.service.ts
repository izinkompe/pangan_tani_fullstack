import 'server-only'
import { and, desc, eq, inArray, or } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { logger } from '@/lib/logger'
import {
  auditLogs,
  farmerStores,
  orders,
  paymentAttempts,
  paymentEvents,
  userProfiles,
} from '@/lib/db/schema'
import { fetchMidtransOrderStatus } from '@/lib/server/payments/midtrans-client'
import {
  isMidtransAmountValid,
  mapMidtransStatusToAttemptStatus,
  parseMidtransGrossAmountIdr,
} from '@/lib/server/payments/midtrans-helpers'
import type {
  AdminPaymentDetail,
  AdminPaymentEventItem,
  AdminPaymentItem,
  AdminPaymentReconcileResponse,
} from '@/types/api/admin'
import type { AdminPaymentQueryDTO } from './admin.dto'

export async function listAdminPayments(query: AdminPaymentQueryDTO): Promise<AdminPaymentItem[]> {
  const db = getDb()

  const rows = await db
    .select({
      id: paymentAttempts.id,
      orderId: paymentAttempts.orderId,
      providerOrderId: paymentAttempts.providerOrderId,
      providerTransactionId: paymentAttempts.providerTransactionId,
      amount: paymentAttempts.amount,
      method: paymentAttempts.method,
      status: paymentAttempts.status,
      providerStatus: paymentAttempts.providerStatus,
      isAnomaly: paymentAttempts.isAnomaly,
      anomalyReason: paymentAttempts.anomalyReason,
      paidAt: paymentAttempts.paidAt,
      expiresAt: paymentAttempts.expiresAt,
      lastSyncedAt: paymentAttempts.lastSyncedAt,
      createdAt: paymentAttempts.createdAt,
      commodityName: orders.commodityNameSnapshot,
      buyerName: userProfiles.name,
      farmerId: orders.farmerId,
    })
    .from(paymentAttempts)
    .innerJoin(orders, eq(paymentAttempts.orderId, orders.id))
    .innerJoin(userProfiles, eq(orders.buyerId, userProfiles.userId))
    .orderBy(desc(paymentAttempts.createdAt))
    .limit(query.limit ?? 20)
    .offset(query.offset ?? 0)

  if (rows.length === 0) {
    return []
  }

  const farmerIds = Array.from(new Set(rows.map((r) => r.farmerId)))
  const [farmerProfilesRows, storesRows] = await Promise.all([
    farmerIds.length > 0
      ? db
          .select({ userId: userProfiles.userId, name: userProfiles.name })
          .from(userProfiles)
          .where(inArray(userProfiles.userId, farmerIds))
      : Promise.resolve([]),
    farmerIds.length > 0
      ? db
          .select({ farmerId: farmerStores.farmerId, storeName: farmerStores.storeName })
          .from(farmerStores)
          .where(inArray(farmerStores.farmerId, farmerIds))
      : Promise.resolve([]),
  ])

  const farmerMap = new Map(farmerProfilesRows.map((f) => [f.userId, f.name]))
  const storeMap = new Map(storesRows.map((s) => [s.farmerId, s.storeName]))

  return rows.map((r) => {
    const fName = farmerMap.get(r.farmerId) ?? 'Petani Mitra'
    const sName = storeMap.get(r.farmerId) ?? fName
    return {
      id: r.id,
      orderId: r.orderId,
      buyerName: r.buyerName,
      farmerName: fName,
      storeName: sName,
      commodityName: r.commodityName,
      providerOrderId: r.providerOrderId,
      providerTransactionId: r.providerTransactionId,
      amount: r.amount,
      method: r.method,
      status: r.status,
      providerStatus: r.providerStatus,
      isAnomaly: r.isAnomaly,
      anomalyReason: r.anomalyReason,
      paidAt: r.paidAt ? r.paidAt.toISOString() : null,
      expiresAt: r.expiresAt ? r.expiresAt.toISOString() : null,
      lastSyncedAt: r.lastSyncedAt ? r.lastSyncedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    }
  })
}

export async function getAdminPaymentDetail(paymentId: string): Promise<AdminPaymentDetail | null> {
  const db = getDb()

  const [row] = await db
    .select({
      id: paymentAttempts.id,
      orderId: paymentAttempts.orderId,
      providerOrderId: paymentAttempts.providerOrderId,
      providerTransactionId: paymentAttempts.providerTransactionId,
      amount: paymentAttempts.amount,
      method: paymentAttempts.method,
      status: paymentAttempts.status,
      providerStatus: paymentAttempts.providerStatus,
      isAnomaly: paymentAttempts.isAnomaly,
      anomalyReason: paymentAttempts.anomalyReason,
      rawStatusResponse: paymentAttempts.rawStatusResponse,
      paidAt: paymentAttempts.paidAt,
      expiresAt: paymentAttempts.expiresAt,
      lastSyncedAt: paymentAttempts.lastSyncedAt,
      createdAt: paymentAttempts.createdAt,
      commodityName: orders.commodityNameSnapshot,
      buyerName: userProfiles.name,
      farmerId: orders.farmerId,
    })
    .from(paymentAttempts)
    .innerJoin(orders, eq(paymentAttempts.orderId, orders.id))
    .innerJoin(userProfiles, eq(orders.buyerId, userProfiles.userId))
    .where(eq(paymentAttempts.id, paymentId))
    .limit(1)

  if (!row) return null

  const [farmer, store, eventRows] = await Promise.all([
    db
      .select({ name: userProfiles.name })
      .from(userProfiles)
      .where(eq(userProfiles.userId, row.farmerId))
      .limit(1),
    db
      .select({ storeName: farmerStores.storeName })
      .from(farmerStores)
      .where(eq(farmerStores.farmerId, row.farmerId))
      .limit(1),
    db
      .select()
      .from(paymentEvents)
      .where(eq(paymentEvents.paymentAttemptId, paymentId))
      .orderBy(desc(paymentEvents.createdAt)),
  ])

  const fName = farmer[0]?.name ?? 'Petani Mitra'
  const sName = store[0]?.storeName ?? fName

  const events: AdminPaymentEventItem[] = eventRows.map((e) => ({
    id: e.id,
    eventType: e.eventType,
    status: e.status,
    isAnomaly: e.isAnomaly,
    createdAt: e.createdAt.toISOString(),
    summary: `${e.eventType} - Status ${e.status}`,
  }))

  return {
    id: row.id,
    orderId: row.orderId,
    buyerName: row.buyerName,
    farmerName: fName,
    storeName: sName,
    commodityName: row.commodityName,
    providerOrderId: row.providerOrderId,
    providerTransactionId: row.providerTransactionId,
    amount: row.amount,
    method: row.method,
    status: row.status,
    providerStatus: row.providerStatus,
    isAnomaly: row.isAnomaly,
    anomalyReason: row.anomalyReason,
    rawStatusResponse:
      typeof row.rawStatusResponse === 'object' && row.rawStatusResponse !== null
        ? (row.rawStatusResponse as Record<string, unknown>)
        : null,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    lastSyncedAt: row.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    events,
  }
}

export async function reconcileAdminPayment(
  adminId: string,
  paymentId: string
): Promise<AdminPaymentReconcileResponse> {
  const db = getDb()
  const now = new Date()

  const [attempt] = await db
    .select()
    .from(paymentAttempts)
    .where(eq(paymentAttempts.id, paymentId))
    .limit(1)

  if (!attempt) {
    throw new ApiError(404, 'Transaksi pembayaran tidak ditemukan', 'NOT_FOUND')
  }

  const providerResult = await fetchMidtransOrderStatus(attempt.providerOrderId)
  const previousStatus = attempt.status

  if (!providerResult) {
    await db
      .update(paymentAttempts)
      .set({
        isAnomaly: true,
        anomalyReason: 'Order ID tidak terdaftar di Midtrans',
        lastSyncedAt: now,
        updatedAt: now,
      })
      .where(eq(paymentAttempts.id, paymentId))

    await db.insert(auditLogs).values({
      actorId: adminId,
      action: 'admin:reconcile_payment',
      targetType: 'payment_attempt',
      targetId: paymentId,
      beforeState: { status: previousStatus },
      afterState: { status: previousStatus, isAnomaly: true, reason: 'NOT_FOUND_AT_PROVIDER' },
    })

    return {
      paymentId,
      providerOrderId: attempt.providerOrderId,
      previousStatus,
      currentStatus: previousStatus,
      syncedAt: now.toISOString(),
      matched: false,
      note: 'Order ID tidak terdaftar pada gateway Midtrans',
    }
  }

  const mappedStatus = mapMidtransStatusToAttemptStatus(
    providerResult.transactionStatus,
    providerResult.fraudStatus
  )

  const providerGrossAmount = parseMidtransGrossAmountIdr(providerResult.grossAmount)
  const amountMatched = isMidtransAmountValid(mappedStatus, providerGrossAmount, attempt.amount)

  const isAnomaly = !amountMatched || mappedStatus === 'anomaly'
  const finalStatus = isAnomaly ? 'anomaly' : mappedStatus
  const anomalyReason = !amountMatched
    ? `Selisih nominal: terdata Rp ${attempt.amount}, provider Rp ${providerGrossAmount}`
    : mappedStatus === 'anomaly'
      ? `Status mencurigakan: ${providerResult.transactionStatus}`
      : null

  await db.transaction(async (tx) => {
    await tx
      .update(paymentAttempts)
      .set({
        status: finalStatus,
        providerStatus: providerResult.transactionStatus,
        providerTransactionId: providerResult.transactionId ?? attempt.providerTransactionId,
        method: providerResult.paymentType ?? attempt.method,
        paidAt: finalStatus === 'paid' ? (attempt.paidAt ?? now) : attempt.paidAt,
        isAnomaly,
        anomalyReason,
        rawStatusResponse: providerResult as unknown as Record<string, unknown>,
        lastSyncedAt: now,
        updatedAt: now,
      })
      .where(eq(paymentAttempts.id, paymentId))

    if (finalStatus === 'paid' && !isAnomaly) {
      await tx
        .update(orders)
        .set({ status: 'processing', updatedAt: now })
        .where(
          and(
            eq(orders.id, attempt.orderId),
            or(eq(orders.status, 'pending_payment'), eq(orders.status, 'payment_submitted'))
          )
        )
    }

    await tx.insert(paymentEvents).values({
      paymentAttemptId: paymentId,
      providerOrderId: attempt.providerOrderId,
      dedupeKey: `sync-${paymentId}-${now.getTime()}`,
      eventType: 'payment.reconcile',
      status: finalStatus,
      isAnomaly,
      sanitizedPayload: {
        providerStatus: providerResult.transactionStatus,
        statusCode: providerResult.statusCode,
      },
    })

    await tx.insert(auditLogs).values({
      actorId: adminId,
      action: 'admin:reconcile_payment',
      targetType: 'payment_attempt',
      targetId: paymentId,
      beforeState: { status: previousStatus },
      afterState: {
        status: finalStatus,
        providerStatus: providerResult.transactionStatus,
        isAnomaly,
      },
    })
  })

  logger.info(
    {
      event: 'admin_payment_reconciled',
      adminId,
      paymentId,
      providerOrderId: attempt.providerOrderId,
      previousStatus,
      currentStatus: finalStatus,
      isAnomaly,
    },
    'Rekonsiliasi pembayaran admin selesai'
  )

  return {
    paymentId,
    providerOrderId: attempt.providerOrderId,
    previousStatus,
    currentStatus: finalStatus,
    syncedAt: now.toISOString(),
    matched: !isAnomaly,
    note: isAnomaly
      ? (anomalyReason ?? 'Terdeteksi perbedaan status pada provider')
      : `Sinkronisasi sukses: status ${finalStatus}`,
  }
}
