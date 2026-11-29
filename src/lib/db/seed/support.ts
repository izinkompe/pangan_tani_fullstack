import * as schema from '../schema'
import { SEED_IDS } from './ids'
import type { SeedDb } from './reference-and-users'

export async function seedSupportAndAuditData(db: SeedDb, now: Date) {
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)

  await db
    .insert(schema.complaints)
    .values([
      {
        id: SEED_IDS.complaint1,
        orderId: SEED_IDS.order7Disputed,
        buyerId: SEED_IDS.buyer,
        farmerId: SEED_IDS.farmer2,
        type: 'weight_discrepancy',
        status: 'in_investigation',
        description: 'Berat kentang saat ditimbang ulang kurang 2.5 kg dari nota 15 kg.',
      },
      {
        id: SEED_IDS.complaint2Resolved,
        orderId: SEED_IDS.order6Cancelled,
        buyerId: SEED_IDS.buyer,
        farmerId: SEED_IDS.farmer,
        type: 'cancellation_request',
        status: 'resolved',
        description: 'Salah memilih jadwal pengambilan dan mengajukan pembatalan.',
        resolutionNote: 'Disetujui dan dana dikembalikan penuh melalui transfer manual.',
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.complaintMessages)
    .values([
      {
        id: SEED_IDS.complaintMsg1,
        complaintId: SEED_IDS.complaint1,
        senderId: SEED_IDS.buyer,
        message: 'Berikut foto hasil timbang ulang di dapur kami (12.5 kg).',
      },
      {
        id: SEED_IDS.complaintMsg2,
        complaintId: SEED_IDS.complaint1,
        senderId: SEED_IDS.farmer2,
        message: 'Mohon maaf, kami cek ulang catatan timbang gudang dan bersedia refund selisih.',
      },
      {
        id: SEED_IDS.complaintMsg3,
        complaintId: SEED_IDS.complaint1,
        senderId: SEED_IDS.admin,
        message: 'Tim admin sedang memproses pengembalian dana selisih 2.5 kg.',
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.complaintAttachments)
    .values([
      {
        id: SEED_IDS.complaintAttachment1,
        complaintId: SEED_IDS.complaint1,
        messageId: SEED_IDS.complaintMsg1,
        objectKey: 'complaints/seed/timbangan-kentang.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 245760,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.refunds)
    .values([
      {
        id: SEED_IDS.refund1,
        complaintId: SEED_IDS.complaint1,
        orderId: SEED_IDS.order7Disputed,
        referenceCode: 'RF-SEED-2026-001',
        amountIdr: 27500,
        reason: 'Kompensasi selisih berat 2.5 kg kentang Grade B.',
        status: 'pending',
        refundMethod: 'manual_transfer',
      },
      {
        id: SEED_IDS.refund2Completed,
        complaintId: SEED_IDS.complaint2Resolved,
        orderId: SEED_IDS.order6Cancelled,
        referenceCode: 'RF-SEED-2026-002',
        amountIdr: 42000,
        reason: 'Pengembalian penuh pembatalan pesanan.',
        status: 'completed',
        refundMethod: 'gateway',
        processedBy: SEED_IDS.admin,
        confirmedAt: yesterday,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.notifications)
    .values([
      {
        id: SEED_IDS.notification1,
        userId: SEED_IDS.buyer,
        eventKey: 'seed-notif-buyer-payment-reminder',
        type: 'payment_reminder',
        title: 'Selesaikan Pembayaran Pesanan',
        message: 'Pesanan Tomat Ceri Hidroponik menunggu pembayaran sebelum batas waktu.',
        href: `/dashboard/buyer/orders/${SEED_IDS.order}`,
        isRead: false,
      },
      {
        id: SEED_IDS.notification2,
        userId: SEED_IDS.buyer,
        eventKey: 'seed-notif-buyer-schedule-proposal',
        type: 'schedule_proposal',
        title: 'Usulan Jadwal Pengambilan Baru',
        message: 'Koperasi Tani Pangalengan mengusulkan perubahan jadwal pengambilan Stroberi.',
        href: `/dashboard/buyer/orders/${SEED_IDS.order3Processing}`,
        isRead: false,
      },
      {
        id: SEED_IDS.notification3,
        userId: SEED_IDS.farmer,
        eventKey: 'seed-notif-farmer-new-order',
        type: 'order_update',
        title: 'Pesanan Baru Masuk',
        message: 'Hendra Wijaya mengirimkan bukti bayar untuk 10 kg Tomat Ceri Hidroponik.',
        href: `/dashboard/farmer/orders/${SEED_IDS.order2Submitted}`,
        isRead: false,
      },
      {
        id: SEED_IDS.notification4,
        userId: SEED_IDS.farmer3,
        eventKey: 'seed-notif-farmer3-verification',
        type: 'farmer_verification_update',
        title: 'Verifikasi Sedang Ditinjau',
        message: 'Pengajuan verifikasi kebun Anda sedang dalam antrean tinjauan admin.',
        href: '/dashboard/farmer/verification',
        isRead: true,
      },
      {
        id: SEED_IDS.notification5,
        userId: SEED_IDS.admin,
        eventKey: 'seed-notif-admin-complaint',
        type: 'complaint_update',
        title: 'Sengketa Pesanan Memerlukan Tindakan',
        message: 'Pengaduan selisih berat pada pesanan Kentang Dieng Grade B menunggu refund.',
        href: '/dashboard/admin/complaints',
        isRead: false,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.auditLogs)
    .values([
      {
        id: SEED_IDS.auditLog1,
        actorId: SEED_IDS.admin,
        action: 'farmer_verification.approve',
        targetType: 'farmer_verification',
        targetId: SEED_IDS.verification1,
        beforeState: { status: 'under_review' },
        afterState: { status: 'approved' },
      },
      {
        id: SEED_IDS.auditLog2,
        actorId: SEED_IDS.admin,
        action: 'payment.verify',
        targetType: 'payment',
        targetId: SEED_IDS.payment2,
        beforeState: { status: 'under_review' },
        afterState: { status: 'verified' },
      },
      {
        id: SEED_IDS.auditLog3,
        actorId: SEED_IDS.admin,
        action: 'refund.complete',
        targetType: 'refund',
        targetId: SEED_IDS.refund2Completed,
        beforeState: { status: 'processing' },
        afterState: { status: 'completed' },
      },
    ])
    .onConflictDoNothing()
}
