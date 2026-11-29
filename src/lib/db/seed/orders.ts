import * as schema from '../schema'
import { SEED_IDS } from './ids'
import type { SeedDb } from './reference-and-users'

export async function seedOrdersAndPayments(db: SeedDb, now: Date) {
  const todayStr = now.toISOString().slice(0, 10)
  const tomorrowStr = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const in30Min = new Date(now.getTime() + 30 * 60 * 1000)
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)

  const briBank = {
    bankName: 'BRI',
    accountNumber: '123401002345501',
    accountHolderName: 'Budi Santoso',
  }

  const bcaBank = {
    bankName: 'BCA',
    accountNumber: '7770889911',
    accountHolderName: 'Koperasi Tani Pangalengan',
  }

  const buyer1Address = {
    label: 'Dapur Utama',
    areaName: 'Coblong, Kota Bandung',
    fullAddress: 'Jl. Dipatiukur No. 48, Lebakgede, Coblong, Kota Bandung',
  }

  const buyer2Address = {
    label: 'Dapur Pusat Katering',
    areaName: 'Setiabudi, Kota Bandung',
    fullAddress: 'Jl. Dr. Setiabudi No. 210, Ledeng, Kota Bandung',
  }

  await db
    .insert(schema.orders)
    .values([
      {
        id: SEED_IDS.order,
        offerId: SEED_IDS.offer,
        buyerId: SEED_IDS.buyer,
        farmerId: SEED_IDS.farmer,
        status: 'pending_payment',
        commodityNameSnapshot: 'Tomat Ceri Hidroponik',
        pricePerKgSnapshot: 14000,
        quantityKg: '5.000',
        totalPrice: 70000,
        scheduleSlotSnapshot: {
          id: SEED_IDS.slot,
          date: todayStr,
          startTime: '08:00',
          endTime: '11:00',
        },
        bankAccountSnapshot: briBank,
        pickupAddressSnapshot: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
        buyerAddressSnapshot: buyer1Address,
        contactName: 'Ratna Sari',
        contactPhone: '081234567890',
        paymentDeadlineAt: in30Min,
      },
      {
        id: SEED_IDS.order2Submitted,
        offerId: SEED_IDS.offer,
        buyerId: SEED_IDS.buyer2,
        farmerId: SEED_IDS.farmer,
        status: 'payment_submitted',
        commodityNameSnapshot: 'Tomat Ceri Hidroponik',
        pricePerKgSnapshot: 14000,
        quantityKg: '10.000',
        totalPrice: 140000,
        scheduleSlotSnapshot: {
          id: SEED_IDS.slot1Evening,
          date: tomorrowStr,
          startTime: '14:00',
          endTime: '17:00',
        },
        bankAccountSnapshot: briBank,
        pickupAddressSnapshot: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
        buyerAddressSnapshot: buyer2Address,
        contactName: 'Hendra Wijaya',
        contactPhone: '081355556666',
        paymentDeadlineAt: in30Min,
      },
      {
        id: SEED_IDS.order3Processing,
        offerId: SEED_IDS.offer3,
        buyerId: SEED_IDS.buyer,
        farmerId: SEED_IDS.farmer2,
        status: 'processing',
        commodityNameSnapshot: 'Stroberi Matang Segera',
        pricePerKgSnapshot: 24000,
        quantityKg: '5.000',
        totalPrice: 120000,
        scheduleSlotSnapshot: {
          id: SEED_IDS.slot3Morning,
          date: todayStr,
          startTime: '09:00',
          endTime: '12:00',
        },
        proposedScheduleSlot: {
          id: SEED_IDS.slot3Morning,
          date: tomorrowStr,
          startTime: '08:00',
          endTime: '10:00',
        },
        scheduleProposalStatus: 'pending',
        scheduleProposalNote: 'Pengambilan diundur besok pagi karena hujan deras di kebun.',
        bankAccountSnapshot: bcaBank,
        pickupAddressSnapshot: 'Jl. Raya Pangalengan Km 18, Margamulya',
        buyerAddressSnapshot: buyer1Address,
        contactName: 'Ratna Sari',
        contactPhone: '081234567890',
        paymentDeadlineAt: oneHourAgo,
      },
      {
        id: SEED_IDS.order4Ready,
        offerId: SEED_IDS.offer4,
        buyerId: SEED_IDS.buyer2,
        farmerId: SEED_IDS.farmer2,
        status: 'ready_for_pickup',
        commodityNameSnapshot: 'Kentang Dieng Grade B',
        pricePerKgSnapshot: 11000,
        quantityKg: '10.000',
        totalPrice: 110000,
        scheduleSlotSnapshot: {
          id: SEED_IDS.slot4Afternoon,
          date: tomorrowStr,
          startTime: '13:00',
          endTime: '16:00',
        },
        scheduleProposalStatus: 'accepted',
        bankAccountSnapshot: bcaBank,
        pickupAddressSnapshot: 'Jl. Raya Pangalengan Km 18, Margamulya',
        buyerAddressSnapshot: buyer2Address,
        contactName: 'Hendra Wijaya',
        contactPhone: '081355556666',
        paymentDeadlineAt: oneHourAgo,
      },
      {
        id: SEED_IDS.order5Completed,
        offerId: SEED_IDS.offer2,
        buyerId: SEED_IDS.buyer,
        farmerId: SEED_IDS.farmer,
        status: 'completed',
        commodityNameSnapshot: 'Wortel Organik Bentuk Unik',
        pricePerKgSnapshot: 9000,
        quantityKg: '8.000',
        totalPrice: 72000,
        confirmedWeightKg: '8.200',
        scheduleSlotSnapshot: {
          id: SEED_IDS.slot2Morning,
          date: todayStr,
          startTime: '08:00',
          endTime: '11:00',
        },
        receiptConfirmedAt: yesterday,
        bankAccountSnapshot: briBank,
        pickupAddressSnapshot: 'Kp. Cibodas RT 03/05, Maribaya, Lembang',
        buyerAddressSnapshot: buyer1Address,
        contactName: 'Ratna Sari',
        contactPhone: '081234567890',
        paymentDeadlineAt: yesterday,
      },
      {
        id: SEED_IDS.order6Cancelled,
        offerId: SEED_IDS.offer,
        buyerId: SEED_IDS.buyer,
        farmerId: SEED_IDS.farmer,
        status: 'cancelled',
        commodityNameSnapshot: 'Tomat Ceri Hidroponik',
        pricePerKgSnapshot: 14000,
        quantityKg: '3.000',
        totalPrice: 42000,
        restockDecision: 'restocked',
        restockDecidedAt: yesterday,
        restockNote: 'Stok masih segar dan dikembalikan ke katalog aktif.',
        scheduleSlotSnapshot: {
          id: SEED_IDS.slot,
          date: todayStr,
          startTime: '08:00',
          endTime: '11:00',
        },
        bankAccountSnapshot: briBank,
        pickupAddressSnapshot: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
        buyerAddressSnapshot: buyer1Address,
        contactName: 'Ratna Sari',
        contactPhone: '081234567890',
        notes: 'Dibatalkan oleh pembeli sebelum pembayaran.',
        paymentDeadlineAt: yesterday,
      },
      {
        id: SEED_IDS.order7Disputed,
        offerId: SEED_IDS.offer4,
        buyerId: SEED_IDS.buyer,
        farmerId: SEED_IDS.farmer2,
        status: 'disputed',
        commodityNameSnapshot: 'Kentang Dieng Grade B',
        pricePerKgSnapshot: 11000,
        quantityKg: '15.000',
        totalPrice: 165000,
        confirmedWeightKg: '12.500',
        weightDiscrepancyNote: 'Timbangan aktual saat diterima hanya 12.5 kg dari 15 kg.',
        scheduleSlotSnapshot: {
          id: SEED_IDS.slot4Afternoon,
          date: todayStr,
          startTime: '13:00',
          endTime: '16:00',
        },
        bankAccountSnapshot: bcaBank,
        pickupAddressSnapshot: 'Jl. Raya Pangalengan Km 18, Margamulya',
        buyerAddressSnapshot: buyer1Address,
        contactName: 'Ratna Sari',
        contactPhone: '081234567890',
        paymentDeadlineAt: yesterday,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.payments)
    .values([
      {
        id: SEED_IDS.payment1,
        orderId: SEED_IDS.order2Submitted,
        status: 'under_review',
        amount: 140000,
        proofObjectKey: 'payments/seed/proof-order-2.jpg',
        notes: 'Transfer via BRI Mobile.',
      },
      {
        id: SEED_IDS.payment2,
        orderId: SEED_IDS.order3Processing,
        status: 'verified',
        amount: 120000,
        proofObjectKey: 'payments/seed/proof-order-3.jpg',
        verifiedBy: SEED_IDS.admin,
        verifiedAt: oneHourAgo,
      },
      {
        id: SEED_IDS.payment3,
        orderId: SEED_IDS.order5Completed,
        status: 'verified',
        amount: 72000,
        proofObjectKey: 'payments/seed/proof-order-5.jpg',
        verifiedBy: SEED_IDS.admin,
        verifiedAt: yesterday,
      },
      {
        id: SEED_IDS.payment4,
        orderId: SEED_IDS.order7Disputed,
        status: 'verified',
        amount: 165000,
        proofObjectKey: 'payments/seed/proof-order-7.jpg',
        verifiedBy: SEED_IDS.admin,
        verifiedAt: yesterday,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.paymentAttempts)
    .values([
      {
        id: SEED_IDS.attempt1,
        orderId: SEED_IDS.order,
        providerOrderId: 'PT-SEED-ORDER-001',
        amount: 70000,
        method: 'qris',
        status: 'pending',
        providerStatus: 'pending',
        snapToken: 'seed-snap-token-001',
        snapRedirectUrl: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/seed-001',
        expiresAt: in30Min,
        lastSyncedAt: now,
      },
      {
        id: SEED_IDS.attempt2,
        orderId: SEED_IDS.order3Processing,
        providerOrderId: 'PT-SEED-ORDER-003',
        providerTransactionId: 'midtrans-tx-seed-003',
        amount: 120000,
        method: 'bank_transfer',
        status: 'paid',
        providerStatus: 'settlement',
        paidAt: oneHourAgo,
        lastSyncedAt: oneHourAgo,
        rawStatusResponse: { transaction_status: 'settlement', gross_amount: '120000.00' },
      },
      {
        id: SEED_IDS.attempt3,
        orderId: SEED_IDS.order5Completed,
        providerOrderId: 'PT-SEED-ORDER-005',
        providerTransactionId: 'midtrans-tx-seed-005',
        amount: 72000,
        method: 'gopay',
        status: 'paid',
        providerStatus: 'settlement',
        paidAt: yesterday,
        lastSyncedAt: yesterday,
        rawStatusResponse: { transaction_status: 'settlement', gross_amount: '72000.00' },
      },
      {
        id: SEED_IDS.attempt4Anomaly,
        orderId: SEED_IDS.order4Ready,
        providerOrderId: 'PT-SEED-ORDER-004',
        providerTransactionId: 'midtrans-tx-seed-004',
        amount: 110000,
        method: 'bank_transfer',
        status: 'anomaly',
        providerStatus: 'settlement',
        paidAt: oneHourAgo,
        lastSyncedAt: now,
        isAnomaly: true,
        anomalyReason: 'Nominal webhook 115000 berbeda dengan nilai pesanan 110000.',
        rawStatusResponse: { transaction_status: 'settlement', gross_amount: '115000.00' },
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.paymentEvents)
    .values([
      {
        id: SEED_IDS.paymentEvent1,
        paymentAttemptId: SEED_IDS.attempt2,
        providerOrderId: 'PT-SEED-ORDER-003',
        dedupeKey: 'seed-evt-order-003-settlement',
        eventType: 'webhook',
        status: 'settlement',
        sanitizedPayload: { order_id: 'PT-SEED-ORDER-003', transaction_status: 'settlement' },
      },
      {
        id: SEED_IDS.paymentEvent2,
        paymentAttemptId: SEED_IDS.attempt3,
        providerOrderId: 'PT-SEED-ORDER-005',
        dedupeKey: 'seed-evt-order-005-settlement',
        eventType: 'webhook',
        status: 'settlement',
        sanitizedPayload: { order_id: 'PT-SEED-ORDER-005', transaction_status: 'settlement' },
      },
      {
        id: SEED_IDS.paymentEvent3,
        paymentAttemptId: SEED_IDS.attempt4Anomaly,
        providerOrderId: 'PT-SEED-ORDER-004',
        dedupeKey: 'seed-evt-order-004-anomaly',
        eventType: 'webhook',
        status: 'settlement',
        sanitizedPayload: { order_id: 'PT-SEED-ORDER-004', gross_amount: '115000.00' },
        isAnomaly: true,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.stockMovements)
    .values([
      {
        id: SEED_IDS.movement1,
        offerId: SEED_IDS.offer,
        orderId: SEED_IDS.order,
        actorId: SEED_IDS.buyer,
        type: 'reserve',
        quantityKg: '5.000',
        reason: 'Reservasi stok untuk pesanan pending_payment.',
      },
      {
        id: SEED_IDS.movement2,
        offerId: SEED_IDS.offer2,
        orderId: SEED_IDS.order5Completed,
        actorId: SEED_IDS.buyer,
        type: 'sold',
        quantityKg: '8.000',
        reason: 'Pesanan selesai dan dikonfirmasi pembeli.',
      },
      {
        id: SEED_IDS.movement3,
        offerId: SEED_IDS.offer,
        orderId: SEED_IDS.order6Cancelled,
        actorId: SEED_IDS.farmer,
        type: 'restock',
        quantityKg: '3.000',
        reason: 'Restock dari pesanan yang dibatalkan.',
      },
      {
        id: SEED_IDS.movement4,
        offerId: SEED_IDS.offer6Expired,
        actorId: SEED_IDS.farmer2,
        type: 'discarded',
        quantityKg: '5.000',
        reason: 'Sisa stok kedaluwarsa tidak layak jual.',
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.idempotencyKeys)
    .values([
      {
        id: SEED_IDS.idempotency1,
        buyerId: SEED_IDS.buyer,
        key: 'seed-idem-order-001',
        orderId: SEED_IDS.order,
        responseSnapshot: { orderId: SEED_IDS.order, status: 'pending_payment' },
      },
      {
        id: SEED_IDS.idempotency2,
        buyerId: SEED_IDS.buyer2,
        key: 'seed-idem-order-002',
        orderId: SEED_IDS.order2Submitted,
        responseSnapshot: { orderId: SEED_IDS.order2Submitted, status: 'payment_submitted' },
      },
    ])
    .onConflictDoNothing()
}
