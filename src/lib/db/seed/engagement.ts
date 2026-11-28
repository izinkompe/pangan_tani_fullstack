import * as schema from '../schema'
import { SEED_IDS } from './ids'
import type { SeedDb } from './reference-and-users'

export async function seedEngagementData(db: SeedDb, now: Date) {
  const threeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
  const fiveDays = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000)

  await db
    .insert(schema.userFavoriteOffers)
    .values([
      { userId: SEED_IDS.buyer, offerId: SEED_IDS.offer },
      { userId: SEED_IDS.buyer, offerId: SEED_IDS.offer3 },
      { userId: SEED_IDS.buyer2, offerId: SEED_IDS.offer4 },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.bookmarkLists)
    .values([
      {
        id: SEED_IDS.bookmarkList1,
        userId: SEED_IDS.buyer,
        name: 'Belanja Mingguan Dapur Kasih',
      },
      {
        id: SEED_IDS.bookmarkList2,
        userId: SEED_IDS.buyer2,
        name: 'Bahan Baku Katering',
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.bookmarkListItems)
    .values([
      { listId: SEED_IDS.bookmarkList1, offerId: SEED_IDS.offer },
      { listId: SEED_IDS.bookmarkList1, offerId: SEED_IDS.offer2 },
      { listId: SEED_IDS.bookmarkList2, offerId: SEED_IDS.offer4 },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerFollows)
    .values([
      { userId: SEED_IDS.buyer, farmerId: SEED_IDS.farmer },
      { userId: SEED_IDS.buyer, farmerId: SEED_IDS.farmer2 },
      { userId: SEED_IDS.buyer2, farmerId: SEED_IDS.farmer2 },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerReviews)
    .values([
      {
        id: SEED_IDS.review1,
        orderId: SEED_IDS.order5Completed,
        farmerId: SEED_IDS.farmer,
        buyerId: SEED_IDS.buyer,
        rating: 5,
        comment: 'Wortel sangat segar, timbangan dilebihkan 200 gram. Sangat memuaskan!',
        farmerReply: 'Terima kasih Bu Ratna, ditunggu pesanan berikutnya.',
        farmerRepliedAt: now,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.reviewHelpfulVotes)
    .values([
      {
        reviewId: SEED_IDS.review1,
        userId: SEED_IDS.buyer2,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.needRequests)
    .values([
      {
        id: SEED_IDS.need1,
        buyerId: SEED_IDS.buyer,
        commodityName: 'Tomat Ceri Merah',
        category: 'sayuran',
        quantityKg: '25.000',
        maxPricePerKg: 15000,
        areaName: 'Bandung Raya',
        neededBy: threeDays,
        notes: 'Untuk program makan siang komunitas.',
        status: 'open',
      },
      {
        id: SEED_IDS.need2,
        buyerId: SEED_IDS.buyer2,
        commodityName: 'Kentang Kupas / Grade B',
        category: 'umbi',
        quantityKg: '50.000',
        maxPricePerKg: 12000,
        areaName: 'Bandung & Cimahi',
        neededBy: fiveDays,
        notes: 'Kebutuhan katering acara akhir pekan.',
        status: 'open',
      },
      {
        id: SEED_IDS.need3Fulfilled,
        buyerId: SEED_IDS.buyer,
        commodityName: 'Wortel Organik',
        category: 'sayuran',
        quantityKg: '15.000',
        maxPricePerKg: 10000,
        areaName: 'Lembang',
        neededBy: threeDays,
        status: 'fulfilled',
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.needResponses)
    .values([
      {
        id: SEED_IDS.needResponse1,
        needRequestId: SEED_IDS.need1,
        farmerId: SEED_IDS.farmer,
        offerId: SEED_IDS.offer,
        offeredQuantityKg: '25.000',
        pricePerKg: 14000,
        message: 'Stok tomat ceri kami siap diambil pagi besok.',
      },
      {
        id: SEED_IDS.needResponse2,
        needRequestId: SEED_IDS.need2,
        farmerId: SEED_IDS.farmer2,
        offerId: SEED_IDS.offer4,
        offeredQuantityKg: '50.000',
        pricePerKg: 11000,
        message: 'Koperasi siap sediakan 50 kg kentang Grade B.',
      },
    ])
    .onConflictDoNothing()
}
