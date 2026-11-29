import type { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from '../schema'
import { SEED_IDS } from './ids'

export type SeedDb = ReturnType<typeof drizzle<typeof schema>>

export const SEED_CARBON_FACTORS = [
  { category: 'sayuran', label: 'Sayuran Segar', co2eKgPerKg: '0.450', source: 'FAO/IPCC' },
  { category: 'buah', label: 'Buah-buahan', co2eKgPerKg: '0.520', source: 'FAO/IPCC' },
  { category: 'umbi', label: 'Umbi-umbian', co2eKgPerKg: '0.380', source: 'FAO/IPCC' },
  { category: 'rempah', label: 'Rempah & Bumbu', co2eKgPerKg: '0.610', source: 'FAO/IPCC' },
  { category: 'biji', label: 'Biji-bijian & Padi', co2eKgPerKg: '0.890', source: 'FAO/IPCC' },
]

export const SEED_USERS = [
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
  {
    userId: SEED_IDS.buyer2,
    role: 'buyer' as const,
    name: 'Hendra Wijaya',
    email: 'hendra@kateringnusantara.id',
    phone: '081355556666',
    phoneVerified: true,
    organization: 'Katering Nusantara',
    isVerifiedFarmer: false,
  },
  {
    userId: SEED_IDS.farmer2,
    role: 'farmer' as const,
    name: 'Siti Aminah',
    email: 'siti@koperasipangalengan.id',
    phone: '081377778888',
    phoneVerified: true,
    organization: 'Koperasi Tani Pangalengan',
    isVerifiedFarmer: true,
  },
  {
    userId: SEED_IDS.farmer3,
    role: 'farmer' as const,
    name: 'Joko Prasetyo',
    email: 'joko@kebunciwidey.id',
    phone: '081399990000',
    phoneVerified: true,
    organization: 'Kebun Organik Ciwidey',
    isVerifiedFarmer: false,
  },
]

export async function seedCarbonFactors(db: SeedDb) {
  await db.insert(schema.carbonFactors).values(SEED_CARBON_FACTORS).onConflictDoNothing()
}

export async function seedUsersAndFarmerData(db: SeedDb, now: Date) {
  const reviewedAt = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000)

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
    .insert(schema.userAddresses)
    .values([
      {
        id: SEED_IDS.addressBuyer1Primary,
        userId: SEED_IDS.buyer,
        label: 'Dapur Utama',
        areaName: 'Coblong, Kota Bandung',
        fullAddress: 'Jl. Dipatiukur No. 48, Lebakgede, Coblong, Kota Bandung',
        latitude: -6.8915,
        longitude: 107.6107,
        isDefault: true,
        notes: 'Masuk lewat gerbang samping area bongkar muat.',
      },
      {
        id: SEED_IDS.addressBuyer1Secondary,
        userId: SEED_IDS.buyer,
        label: 'Gudang Pendingin',
        areaName: 'Sukajadi, Kota Bandung',
        fullAddress: 'Jl. Pasteur No. 112, Sukajadi, Kota Bandung',
        latitude: -6.8942,
        longitude: 107.5881,
        isDefault: false,
        notes: 'Penerimaan barang pukul 07.00 - 15.00.',
      },
      {
        id: SEED_IDS.addressBuyer2Primary,
        userId: SEED_IDS.buyer2,
        label: 'Dapur Pusat Katering',
        areaName: 'Setiabudi, Kota Bandung',
        fullAddress: 'Jl. Dr. Setiabudi No. 210, Ledeng, Kota Bandung',
        latitude: -6.8581,
        longitude: 107.5944,
        isDefault: true,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.userPreferences)
    .values([
      {
        userId: SEED_IDS.buyer,
        preferredCategories: ['sayuran', 'buah'],
        maxRadiusKm: 30,
      },
      {
        userId: SEED_IDS.buyer2,
        preferredCategories: ['umbi', 'rempah'],
        maxRadiusKm: 50,
      },
      { userId: SEED_IDS.farmer },
      { userId: SEED_IDS.farmer2 },
      { userId: SEED_IDS.farmer3 },
      { userId: SEED_IDS.admin },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerProfiles)
    .values([
      {
        farmerId: SEED_IDS.farmer,
        farmerType: 'farmer_group',
        farmName: 'Kebun Lembang Sejahtera',
        commodities: ['Tomat Ceri', 'Selada Hidroponik', 'Wortel Organik'],
        pickupNotes: 'Siapkan keranjang atau karung sendiri jika ambil di atas 20 kg.',
      },
      {
        farmerId: SEED_IDS.farmer2,
        farmerType: 'cooperative',
        farmName: 'Koperasi Tani Pangalengan',
        commodities: ['Kentang Dieng', 'Kubis Ungu', 'Stroberi'],
        pickupNotes: 'Akses truk engkel tersedia sampai gudang koperasi.',
      },
      {
        farmerId: SEED_IDS.farmer3,
        farmerType: 'individual',
        farmName: 'Kebun Organik Ciwidey',
        commodities: ['Jahe Merah', 'Cabai Rawit'],
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerStores)
    .values([
      {
        farmerId: SEED_IDS.farmer,
        storeName: 'Kebun Lembang Sejahtera',
        bio: 'Panen segar langsung dari dataran tinggi Lembang.',
        areaName: 'Lembang, Bandung Barat',
        operatingHours: '07:00 - 16:00 WIB',
        pickupInstructions: 'Konfirmasi kedatangan 30 menit sebelum tiba di pos utama.',
        primaryCommodities: ['Tomat Ceri', 'Selada Hidroponik', 'Wortel Organik'],
        isOpen: true,
      },
      {
        farmerId: SEED_IDS.farmer2,
        storeName: 'Koperasi Tani Pangalengan',
        bio: 'Menyalurkan surplus panen petani anggota di wilayah Pangalengan.',
        areaName: 'Pangalengan, Kab. Bandung',
        operatingHours: '06:30 - 15:00 WIB',
        pickupInstructions: 'Ambil di Gudang Koperasi Blok B dekat terminal.',
        primaryCommodities: ['Kentang Dieng', 'Stroberi', 'Kubis Ungu'],
        isOpen: true,
      },
      {
        farmerId: SEED_IDS.farmer3,
        storeName: 'Kebun Organik Ciwidey',
        bio: 'Kebun rempah dan hortikultura skala kecil di Ciwidey.',
        areaName: 'Ciwidey, Kab. Bandung',
        operatingHours: '08:00 - 14:00 WIB',
        primaryCommodities: ['Jahe Merah'],
        isOpen: false,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerBankAccounts)
    .values([
      {
        farmerId: SEED_IDS.farmer,
        bankName: 'BRI',
        accountNumber: '123401002345501',
        accountHolderName: 'Budi Santoso',
        isVerified: true,
      },
      {
        farmerId: SEED_IDS.farmer2,
        bankName: 'BCA',
        accountNumber: '7770889911',
        accountHolderName: 'Koperasi Tani Pangalengan',
        isVerified: true,
      },
      {
        farmerId: SEED_IDS.farmer3,
        bankName: 'Mandiri',
        accountNumber: '1300011223344',
        accountHolderName: 'Joko Prasetyo',
        isVerified: false,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerFarms)
    .values([
      {
        id: SEED_IDS.farm,
        farmerId: SEED_IDS.farmer,
        name: 'Kebun Utama Cikole',
        areaName: 'Lembang, Bandung Barat',
        fullAddress: 'Jl. Raya Tangkuban Parahu Km 12, Cikole, Lembang',
        latitude: -6.8167,
        longitude: 107.6167,
        commodities: ['Tomat Ceri', 'Selada Hidroponik'],
        status: 'active',
        isPrimary: true,
      },
      {
        id: SEED_IDS.farm1Secondary,
        farmerId: SEED_IDS.farmer,
        name: 'Lahan Sayur Cibodas',
        areaName: 'Lembang, Bandung Barat',
        fullAddress: 'Kp. Cibodas RT 03/05, Maribaya, Lembang',
        latitude: -6.8289,
        longitude: 107.6584,
        commodities: ['Wortel Organik'],
        status: 'active',
        isPrimary: false,
      },
      {
        id: SEED_IDS.farm2Primary,
        farmerId: SEED_IDS.farmer2,
        name: 'Gudang & Kebun Margamulya',
        areaName: 'Pangalengan, Kab. Bandung',
        fullAddress: 'Jl. Raya Pangalengan Km 18, Margamulya',
        latitude: -7.1764,
        longitude: 107.5681,
        commodities: ['Kentang Dieng', 'Stroberi', 'Kubis Ungu'],
        status: 'active',
        isPrimary: true,
      },
      {
        id: SEED_IDS.farm3Primary,
        farmerId: SEED_IDS.farmer3,
        name: 'Kebun Rempah Rancabali',
        areaName: 'Ciwidey, Kab. Bandung',
        fullAddress: 'Jl. Raya Ciwidey-Patengan Km 7, Rancabali',
        latitude: -7.1452,
        longitude: 107.3812,
        commodities: ['Jahe Merah'],
        status: 'active',
        isPrimary: true,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(schema.farmerVerifications)
    .values([
      {
        id: SEED_IDS.verification1,
        farmerId: SEED_IDS.farmer,
        idCardNumber: '3217011204850001',
        identityObjectKey: 'verifications/seed/farmer1-ktp.jpg',
        farmObjectKey: 'verifications/seed/farmer1-farm.jpg',
        status: 'approved',
        reviewerId: SEED_IDS.admin,
        reviewNotes: 'Dokumen identitas dan foto kebun sesuai.',
        reviewedAt,
      },
      {
        id: SEED_IDS.verification2,
        farmerId: SEED_IDS.farmer2,
        idCardNumber: '3204055209880003',
        identityObjectKey: 'verifications/seed/farmer2-ktp.jpg',
        farmObjectKey: 'verifications/seed/farmer2-farm.jpg',
        status: 'approved',
        reviewerId: SEED_IDS.admin,
        reviewNotes: 'Terverifikasi sebagai koperasi aktif.',
        reviewedAt,
      },
      {
        id: SEED_IDS.verification3,
        farmerId: SEED_IDS.farmer3,
        idCardNumber: '3204081503920007',
        identityObjectKey: 'verifications/seed/farmer3-ktp.jpg',
        farmObjectKey: 'verifications/seed/farmer3-farm.jpg',
        status: 'pending',
        reviewNotes: 'Menunggu peninjauan admin.',
      },
    ])
    .onConflictDoNothing()
}
