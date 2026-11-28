import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const SEED_IDS = {
  buyer: '00000000-0000-4000-8000-000000000001',
  farmer: '00000000-0000-4000-8000-000000000002',
  admin: '00000000-0000-4000-8000-000000000003',
  farm: '00000000-0000-4000-8000-000000000101',
  offer: '00000000-0000-4000-8000-000000000201',
  slot: '00000000-0000-4000-8000-000000000301',
  order: '00000000-0000-4000-8000-000000000401',
} as const

const SEED_CARBON_FACTORS = [
  { category: 'sayuran', label: 'Sayuran Segar', co2eKgPerKg: '0.450', source: 'FAO/IPCC' },
  { category: 'buah', label: 'Buah-buahan', co2eKgPerKg: '0.520', source: 'FAO/IPCC' },
  { category: 'umbi', label: 'Umbi-umbian', co2eKgPerKg: '0.380', source: 'FAO/IPCC' },
  { category: 'rempah', label: 'Rempah & Bumbu', co2eKgPerKg: '0.610', source: 'FAO/IPCC' },
]

const SEED_USERS = [
  {
    userId: SEED_IDS.buyer,
    role: 'buyer' as const,
    name: 'Ratna Sari',
    email: 'ratna@dapurkasih.org',
    phone: '081234567890',
    phoneVerified: true,
    organization: 'Dapur Kasih Bandung',
    isVerifiedFarmer: false,
  },
  {
    userId: SEED_IDS.farmer,
    role: 'farmer' as const,
    name: 'Budi Santoso',
    email: 'budi@kebunlembang.id',
    phone: '081298765432',
    phoneVerified: true,
    organization: 'Kebun Lembang Sejahtera',
    isVerifiedFarmer: true,
  },
  {
    userId: SEED_IDS.admin,
    role: 'admin' as const,
    name: 'Admin PanganTani',
    email: 'admin@pangantani.id',
    phone: '081100001111',
    phoneVerified: true,
    organization: 'PanganTani Operasional',
    isVerifiedFarmer: false,
  },
]

async function seedCarbonFactors(db: ReturnType<typeof drizzle<typeof schema>>) {
  await db.insert(schema.carbonFactors).values(SEED_CARBON_FACTORS).onConflictDoNothing()
}

async function seedUsersAndFarmerData(db: ReturnType<typeof drizzle<typeof schema>>) {
  const now = new Date()
  await db
    .insert(schema.neonAuthUser)
    .values(
      SEED_USERS.map((user) => ({
        id: user.userId,
        name: user.name,
        email: user.email,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      }))
    )
    .onConflictDoNothing()

  await db.insert(schema.userProfiles).values(SEED_USERS).onConflictDoNothing()

  await db
    .insert(schema.userPreferences)
    .values(SEED_USERS.map((user) => ({ userId: user.userId })))
    .onConflictDoNothing()

  await db
    .insert(schema.farmerProfiles)
    .values({
      farmerId: SEED_IDS.farmer,
      farmerType: 'farmer_group',
      farmName: 'Kebun Lembang Sejahtera',
      commodities: ['Tomat Ceri', 'Selada Hidroponik', 'Wortel Organik'],
    })
    .onConflictDoNothing()

  await db
    .insert(schema.farmerStores)
    .values({
      farmerId: SEED_IDS.farmer,
      storeName: 'Kebun Lembang Sejahtera',
      bio: 'Panen segar langsung dari dataran tinggi Lembang.',
      areaName: 'Lembang, Bandung Barat',
      isOpen: true,
    })
    .onConflictDoNothing()

  await db
    .insert(schema.farmerBankAccounts)
    .values({
      farmerId: SEED_IDS.farmer,
      bankName: 'BRI',
      accountNumber: '123401002345501',
      accountHolderName: 'Budi Santoso',
      isVerified: true,
    })
    .onConflictDoNothing()

  await db
    .insert(schema.farmerFarms)
    .values({
      id: SEED_IDS.farm,
      farmerId: SEED_IDS.farmer,
      name: 'Kebun Utama Cikole',
      areaName: 'Lembang, Bandung Barat',
      fullAddress: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
      latitude: -6.8167,
      longitude: 107.6167,
      commodities: ['Tomat Ceri', 'Selada Hidroponik'],
      isPrimary: true,
    })
    .onConflictDoNothing()
}

async function seedOffersAndOrders(db: ReturnType<typeof drizzle<typeof schema>>) {
  const now = new Date()
  const deadline = new Date(now.getTime() + 24 * 60 * 60 * 1000)

  await db
    .insert(schema.offers)
    .values({
      id: SEED_IDS.offer,
      farmerId: SEED_IDS.farmer,
      farmId: SEED_IDS.farm,
      commodityName: 'Tomat Ceri Hidroponik',
      category: 'sayuran',
      condition: 'fresh_surplus',
      status: 'active',
      description: 'Surplus panen tomat ceri segar pagi ini, siap diambil di lokasi kebun.',
      pricePerKg: 14000,
      minOrderKg: '2.000',
      availableStockKg: '45.000',
      reservedStockKg: '5.000',
      soldStockKg: '0.000',
      harvestDate: now,
      orderDeadline: deadline,
      pickupAddressArea: 'Lembang, Bandung Barat',
      pickupFullAddress: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
      latitude: -6.8167,
      longitude: 107.6167,
    })
    .onConflictDoNothing()

  await db
    .insert(schema.offerScheduleSlots)
    .values({
      id: SEED_IDS.slot,
      offerId: SEED_IDS.offer,
      date: now.toISOString().slice(0, 10),
      startTime: '08:00',
      endTime: '11:00',
      isAvailable: true,
    })
    .onConflictDoNothing()

  await db
    .insert(schema.orders)
    .values({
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
        date: now.toISOString().slice(0, 10),
        startTime: '08:00',
        endTime: '11:00',
      },
      bankAccountSnapshot: {
        bankName: 'BRI',
        accountNumber: '123401002345501',
        accountHolderName: 'Budi Santoso',
      },
      pickupAddressSnapshot: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
      paymentDeadlineAt: new Date(now.getTime() + 30 * 60 * 1000),
    })
    .onConflictDoNothing()
}

async function runSeed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed database tidak boleh dijalankan pada mode production')
  }

  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL belum diatur')
  }

  const pool = new Pool({ connectionString })
  const db = drizzle(pool, { schema })

  try {
    await seedCarbonFactors(db)
    await seedUsersAndFarmerData(db)
    await seedOffersAndOrders(db)
    console.log('Seed database PanganTani selesai secara idempoten.')
  } finally {
    await pool.end()
  }
}

void runSeed()
