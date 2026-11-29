import * as schema from '../schema'
import { SEED_IDS } from './ids'
import type { SeedDb } from './reference-and-users'

export async function seedCatalogData(db: SeedDb, now: Date) {
  const oneDayMs = 24 * 60 * 60 * 1000
  const tomorrow = new Date(now.getTime() + oneDayMs)
  const twoDays = new Date(now.getTime() + 2 * oneDayMs)
  const yesterday = new Date(now.getTime() - oneDayMs)
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)

  const todayStr = now.toISOString().slice(0, 10)
  const tomorrowStr = tomorrow.toISOString().slice(0, 10)

  await db
    .insert(schema.harvestLots)
    .values([
      {
        id: SEED_IDS.lot1,
        farmerId: SEED_IDS.farmer,
        farmId: SEED_IDS.farm,
        commodityName: 'Tomat Ceri Hidroponik',
        category: 'sayuran',
        condition: 'surplus',
        harvestDate: now,
        totalHarvestedKg: '80.000',
        allocatedKg: '60.000',
        notes: 'Panen pagi greenhouse blok A.',
      },
      {
        id: SEED_IDS.lot2,
        farmerId: SEED_IDS.farmer,
        farmId: SEED_IDS.farm1Secondary,
        commodityName: 'Wortel Organik',
        category: 'sayuran',
        condition: 'imperfect_shape',
        harvestDate: now,
        totalHarvestedKg: '100.000',
        allocatedKg: '50.000',
        notes: 'Ukuran bervariasi, rasa tetap manis dan renyah.',
      },
      {
        id: SEED_IDS.lot3,
        farmerId: SEED_IDS.farmer2,
        farmId: SEED_IDS.farm2Primary,
        commodityName: 'Stroberi Pangalengan',
        category: 'buah',
        condition: 'ripe_urgent',
        harvestDate: now,
        totalHarvestedKg: '40.000',
        allocatedKg: '30.000',
        notes: 'Matang pohon, perlu segera diolah atau dijual.',
      },
      {
        id: SEED_IDS.lot4,
        farmerId: SEED_IDS.farmer2,
        farmId: SEED_IDS.farm2Primary,
        commodityName: 'Kentang Dieng Grade B',
        category: 'umbi',
        condition: 'grade_b',
        harvestDate: yesterday,
        totalHarvestedKg: '150.000',
        allocatedKg: '120.000',
        notes: 'Cocok untuk olahan katering dan perkedel.',
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.offers)
    .values([
      {
        id: SEED_IDS.offer,
        farmerId: SEED_IDS.farmer,
        farmId: SEED_IDS.farm,
        harvestLotId: SEED_IDS.lot1,
        commodityName: 'Tomat Ceri Hidroponik',
        category: 'sayuran',
        condition: 'surplus',
        conditionNote: 'Segar, baru dipetik pagi hari.',
        surplusReason: 'Kelebihan panen rutin mitra restoran.',
        estimatedPortionNote: '1 kg isi sekitar 60-70 buah.',
        status: 'active',
        description: 'Surplus panen tomat ceri segar pagi ini, siap diambil di lokasi kebun.',
        pricePerKg: 14000,
        minOrderKg: '2.000',
        availableStockKg: '35.000',
        reservedStockKg: '15.000',
        soldStockKg: '10.000',
        unfitStockKg: '0.000',
        harvestDate: now,
        orderDeadline: tomorrow,
        pickupAddressArea: 'Lembang, Bandung Barat',
        pickupFullAddress: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
        latitude: -6.8167,
        longitude: 107.6167,
      },
      {
        id: SEED_IDS.offer2,
        farmerId: SEED_IDS.farmer,
        farmId: SEED_IDS.farm1Secondary,
        harvestLotId: SEED_IDS.lot2,
        commodityName: 'Wortel Organik Bentuk Unik',
        category: 'sayuran',
        condition: 'imperfect_shape',
        conditionNote: 'Bentuk bercabang atau agak kecil, bebas pestisida.',
        surplusReason: 'Tidak lolos sortir ukuran supermarket.',
        status: 'active',
        description:
          'Wortel organik segar hasil kebun Cibodas, cocok untuk jus, sup, dan katering.',
        pricePerKg: 9000,
        minOrderKg: '5.000',
        availableStockKg: '42.000',
        reservedStockKg: '0.000',
        soldStockKg: '8.000',
        unfitStockKg: '0.000',
        harvestDate: now,
        orderDeadline: twoDays,
        pickupAddressArea: 'Lembang, Bandung Barat',
        pickupFullAddress: 'Kp. Cibodas RT 03/05, Maribaya, Lembang',
        latitude: -6.8289,
        longitude: 107.6584,
      },
      {
        id: SEED_IDS.offer3,
        farmerId: SEED_IDS.farmer2,
        farmId: SEED_IDS.farm2Primary,
        harvestLotId: SEED_IDS.lot3,
        commodityName: 'Stroberi Matang Segera',
        category: 'buah',
        condition: 'ripe_urgent',
        conditionNote: 'Tingkat kematangan 90%, sangat manis untuk selai atau minuman.',
        surplusReason: 'Cuaca cerah mempercepat kematangan serentak.',
        status: 'active',
        description: 'Stroberi segar Pangalengan dengan harga turun otomatis setiap 4 jam.',
        pricePerKg: 24000,
        minOrderKg: '2.000',
        availableStockKg: '20.000',
        reservedStockKg: '5.000',
        soldStockKg: '5.000',
        unfitStockKg: '0.000',
        harvestDate: now,
        orderDeadline: tomorrow,
        pickupAddressArea: 'Pangalengan, Kab. Bandung',
        pickupFullAddress: 'Jl. Raya Pangalengan Km 18, Margamulya',
        latitude: -7.1764,
        longitude: 107.5681,
        dynamicPriceRule: {
          startPrice: 28000,
          minPrice: 16000,
          dropIntervalHours: 4,
          dropAmount: 2000,
        },
        dynamicPriceStartsAt: twoHoursAgo,
      },
      {
        id: SEED_IDS.offer4,
        farmerId: SEED_IDS.farmer2,
        farmId: SEED_IDS.farm2Primary,
        harvestLotId: SEED_IDS.lot4,
        commodityName: 'Kentang Dieng Grade B',
        category: 'umbi',
        condition: 'grade_b',
        conditionNote: 'Kulit sedikit tergores panen, daging umbi mulus.',
        status: 'active',
        description: 'Kentang curah ukuran sedang-kecil siap angkut dari gudang koperasi.',
        pricePerKg: 11000,
        minOrderKg: '10.000',
        availableStockKg: '95.000',
        reservedStockKg: '10.000',
        soldStockKg: '15.000',
        unfitStockKg: '0.000',
        harvestDate: yesterday,
        orderDeadline: twoDays,
        pickupAddressArea: 'Pangalengan, Kab. Bandung',
        pickupFullAddress: 'Jl. Raya Pangalengan Km 18, Margamulya',
        latitude: -7.1764,
        longitude: 107.5681,
      },
      {
        id: SEED_IDS.offer5Draft,
        farmerId: SEED_IDS.farmer,
        farmId: SEED_IDS.farm,
        commodityName: 'Selada Romaine Hidroponik',
        category: 'sayuran',
        condition: 'surplus',
        status: 'draft',
        description: 'Draft penawaran selada romaine untuk panen esok hari.',
        pricePerKg: 18000,
        minOrderKg: '2.000',
        availableStockKg: '25.000',
        reservedStockKg: '0.000',
        soldStockKg: '0.000',
        unfitStockKg: '0.000',
        harvestDate: tomorrow,
        orderDeadline: twoDays,
        pickupAddressArea: 'Lembang, Bandung Barat',
        pickupFullAddress: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
        latitude: -6.8167,
        longitude: 107.6167,
      },
      {
        id: SEED_IDS.offer6Expired,
        farmerId: SEED_IDS.farmer2,
        farmId: SEED_IDS.farm2Primary,
        commodityName: 'Kubis Ungu Segar',
        category: 'sayuran',
        condition: 'surplus',
        status: 'expired',
        description: 'Penawaran kubis ungu yang telah melewati batas waktu pemesanan.',
        pricePerKg: 8500,
        minOrderKg: '5.000',
        availableStockKg: '0.000',
        reservedStockKg: '0.000',
        soldStockKg: '30.000',
        unfitStockKg: '5.000',
        harvestDate: yesterday,
        orderDeadline: yesterday,
        pickupAddressArea: 'Pangalengan, Kab. Bandung',
        pickupFullAddress: 'Jl. Raya Pangalengan Km 18, Margamulya',
        latitude: -7.1764,
        longitude: 107.5681,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.offerScheduleSlots)
    .values([
      {
        id: SEED_IDS.slot,
        offerId: SEED_IDS.offer,
        date: todayStr,
        startTime: '08:00',
        endTime: '11:00',
        isAvailable: true,
      },
      {
        id: SEED_IDS.slot1Evening,
        offerId: SEED_IDS.offer,
        date: tomorrowStr,
        startTime: '14:00',
        endTime: '17:00',
        isAvailable: true,
      },
      {
        id: SEED_IDS.slot2Morning,
        offerId: SEED_IDS.offer2,
        date: tomorrowStr,
        startTime: '08:00',
        endTime: '11:00',
        isAvailable: true,
      },
      {
        id: SEED_IDS.slot3Morning,
        offerId: SEED_IDS.offer3,
        date: todayStr,
        startTime: '09:00',
        endTime: '12:00',
        isAvailable: true,
      },
      {
        id: SEED_IDS.slot4Afternoon,
        offerId: SEED_IDS.offer4,
        date: tomorrowStr,
        startTime: '13:00',
        endTime: '16:00',
        isAvailable: true,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.offerPhotos)
    .values([
      {
        id: SEED_IDS.photo1,
        offerId: SEED_IDS.offer,
        objectKey: 'offers/seed/tomat-ceri-1.jpg',
        url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
        sortOrder: 0,
      },
      {
        id: SEED_IDS.photo2,
        offerId: SEED_IDS.offer2,
        objectKey: 'offers/seed/wortel-organik-1.jpg',
        url: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80',
        sortOrder: 0,
      },
      {
        id: SEED_IDS.photo3,
        offerId: SEED_IDS.offer3,
        objectKey: 'offers/seed/stroberi-1.jpg',
        url: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=800&q=80',
        sortOrder: 0,
      },
      {
        id: SEED_IDS.photo4,
        offerId: SEED_IDS.offer4,
        objectKey: 'offers/seed/kentang-1.jpg',
        url: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
        sortOrder: 0,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerFeaturedOffers)
    .values([
      {
        farmerId: SEED_IDS.farmer,
        offerId: SEED_IDS.offer,
        sortOrder: 0,
      },
      {
        farmerId: SEED_IDS.farmer2,
        offerId: SEED_IDS.offer3,
        sortOrder: 0,
      },
    ])
    .onConflictDoNothing()
}
