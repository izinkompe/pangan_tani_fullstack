import 'server-only'
import { and, asc, desc, eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  farmerBankAccounts,
  farmerFarms,
  farmerFeaturedOffers,
  farmerStores,
  userProfiles,
} from '@/lib/db/schema'
import type { CommodityCategory } from '@/types/api/auth'
import type {
  OwnerFarmerBankAccountDTO,
  OwnerFarmerFarmDTO,
  OwnerFarmerStoreDTO,
  PublicFarmerStoreDTO,
} from './farmers.dto'

const VALID_COMMODITY_CATEGORIES = new Set<string>([
  'sayuran',
  'buah',
  'padi-biji',
  'rempah-umbi',
  'lainnya',
])

function toCommodityCategories(items: string[]): CommodityCategory[] {
  return items.filter((item): item is CommodityCategory => VALID_COMMODITY_CATEGORIES.has(item))
}

export async function findPublicFarmerStore(
  farmerId: string
): Promise<PublicFarmerStoreDTO | null> {
  const db = getDb()
  const [storeRows, featuredRows] = await Promise.all([
    db
      .select({
        farmerId: farmerStores.farmerId,
        farmerName: userProfiles.name,
        isVerifiedFarmer: userProfiles.isVerifiedFarmer,
        storeName: farmerStores.storeName,
        bio: farmerStores.bio,
        logoUrl: farmerStores.logoUrl,
        coverUrl: farmerStores.coverUrl,
        areaName: farmerStores.areaName,
        operatingHours: farmerStores.operatingHours,
        pickupInstructions: farmerStores.pickupInstructions,
        isOpen: farmerStores.isOpen,
      })
      .from(farmerStores)
      .innerJoin(userProfiles, eq(farmerStores.farmerId, userProfiles.userId))
      .where(eq(farmerStores.farmerId, farmerId))
      .limit(1),
    db
      .select({ offerId: farmerFeaturedOffers.offerId })
      .from(farmerFeaturedOffers)
      .where(eq(farmerFeaturedOffers.farmerId, farmerId))
      .orderBy(asc(farmerFeaturedOffers.sortOrder)),
  ])

  const store = storeRows[0]
  if (!store) return null

  return {
    ...store,
    featuredOfferIds: featuredRows.map((row) => row.offerId),
  }
}

export async function findOwnerFarmerStore(farmerId: string): Promise<OwnerFarmerStoreDTO | null> {
  const db = getDb()
  const [storeRows, featuredRows] = await Promise.all([
    db
      .select({
        farmerId: farmerStores.farmerId,
        storeName: farmerStores.storeName,
        bio: farmerStores.bio,
        pickupInstructions: farmerStores.pickupInstructions,
        primaryCommodities: farmerStores.primaryCommodities,
        logoUrl: farmerStores.logoUrl,
        coverUrl: farmerStores.coverUrl,
        updatedAt: farmerStores.updatedAt,
      })
      .from(farmerStores)
      .where(eq(farmerStores.farmerId, farmerId))
      .limit(1),
    db
      .select({ offerId: farmerFeaturedOffers.offerId })
      .from(farmerFeaturedOffers)
      .where(eq(farmerFeaturedOffers.farmerId, farmerId))
      .orderBy(asc(farmerFeaturedOffers.sortOrder)),
  ])

  const store = storeRows[0]
  if (!store) return null

  return {
    farmerId: store.farmerId,
    storeName: store.storeName,
    description: store.bio ?? '',
    publicPickupNotes: store.pickupInstructions ?? '',
    primaryCommodities: toCommodityCategories(store.primaryCommodities),
    featuredOfferIds: featuredRows.map((row) => row.offerId),
    logoImage: store.logoUrl ?? undefined,
    coverImage: store.coverUrl ?? undefined,
    updatedAt: store.updatedAt.toISOString(),
  }
}

export async function findFarmerBankAccount(
  farmerId: string
): Promise<OwnerFarmerBankAccountDTO | null> {
  const db = getDb()
  const rows = await db
    .select({
      bankName: farmerBankAccounts.bankName,
      accountNumber: farmerBankAccounts.accountNumber,
      accountHolderName: farmerBankAccounts.accountHolderName,
      isVerified: farmerBankAccounts.isVerified,
    })
    .from(farmerBankAccounts)
    .where(eq(farmerBankAccounts.farmerId, farmerId))
    .limit(1)
  return rows[0] ?? null
}

const FARM_SELECT = {
  id: farmerFarms.id,
  farmerId: farmerFarms.farmerId,
  name: farmerFarms.name,
  areaName: farmerFarms.areaName,
  fullAddress: farmerFarms.fullAddress,
  latitude: farmerFarms.latitude,
  longitude: farmerFarms.longitude,
  commodities: farmerFarms.commodities,
  pickupNotes: farmerFarms.pickupNotes,
  status: farmerFarms.status,
  createdAt: farmerFarms.createdAt,
  updatedAt: farmerFarms.updatedAt,
}

type FarmRow = {
  id: string
  farmerId: string
  name: string
  areaName: string
  fullAddress: string
  latitude: number
  longitude: number
  commodities: string[]
  pickupNotes: string | null
  status: 'active' | 'archived'
  createdAt: Date
  updatedAt: Date
}

function toOwnerFarmDTO(row: FarmRow): OwnerFarmerFarmDTO {
  return {
    id: row.id,
    farmerId: row.farmerId,
    name: row.name,
    areaName: row.areaName,
    fullAddress: row.fullAddress,
    latitude: row.latitude,
    longitude: row.longitude,
    primaryCommodities: toCommodityCategories(row.commodities),
    pickupNotes: row.pickupNotes ?? undefined,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export async function findFarmerFarms(farmerId: string): Promise<OwnerFarmerFarmDTO[]> {
  const db = getDb()
  const rows = await db
    .select(FARM_SELECT)
    .from(farmerFarms)
    .where(eq(farmerFarms.farmerId, farmerId))
    .orderBy(desc(farmerFarms.isPrimary), desc(farmerFarms.updatedAt))

  return rows.map(toOwnerFarmDTO)
}

export async function findOwnedFarm(
  farmerId: string,
  farmId: string
): Promise<OwnerFarmerFarmDTO | null> {
  const db = getDb()
  const rows = await db
    .select(FARM_SELECT)
    .from(farmerFarms)
    .where(and(eq(farmerFarms.id, farmId), eq(farmerFarms.farmerId, farmerId)))
    .limit(1)
  return rows[0] ? toOwnerFarmDTO(rows[0]) : null
}
