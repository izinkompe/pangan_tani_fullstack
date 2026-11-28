import 'server-only'
import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  farmerBankAccounts,
  farmerFarms,
  farmerFeaturedOffers,
  farmerFollows,
  farmerProfiles,
  farmerReviews,
  farmerStores,
  offers,
  orders,
  userProfiles,
} from '@/lib/db/schema'
import type { CommodityCategory, FarmerType } from '@/types/api/auth'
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

function mapFarmerType(
  value: 'individual' | 'farmer_group' | 'cooperative' | 'agribusiness' | null | undefined
): FarmerType {
  if (value === 'farmer_group') return 'poktan'
  if (value === 'cooperative' || value === 'agribusiness') return 'cooperative'
  return 'individual'
}

export async function findPublicFarmerStore(
  farmerId: string
): Promise<PublicFarmerStoreDTO | null> {
  const db = getDb()
  const [
    storeRows,
    featuredRows,
    activeOffersRows,
    distributedRows,
    followerRows,
    reviewStatsRows,
  ] = await Promise.all([
    db
      .select({
        farmerId: farmerStores.farmerId,
        farmerName: userProfiles.name,
        isVerifiedFarmer: userProfiles.isVerifiedFarmer,
        joinedAt: userProfiles.createdAt,
        farmerType: farmerProfiles.farmerType,
        storeName: farmerStores.storeName,
        bio: farmerStores.bio,
        logoUrl: farmerStores.logoUrl,
        coverUrl: farmerStores.coverUrl,
        areaName: farmerStores.areaName,
        pickupInstructions: farmerStores.pickupInstructions,
        primaryCommodities: farmerStores.primaryCommodities,
      })
      .from(farmerStores)
      .innerJoin(userProfiles, eq(farmerStores.farmerId, userProfiles.userId))
      .leftJoin(farmerProfiles, eq(farmerStores.farmerId, farmerProfiles.farmerId))
      .where(eq(farmerStores.farmerId, farmerId))
      .limit(1),
    db
      .select({ offerId: farmerFeaturedOffers.offerId })
      .from(farmerFeaturedOffers)
      .where(eq(farmerFeaturedOffers.farmerId, farmerId))
      .orderBy(asc(farmerFeaturedOffers.sortOrder)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(offers)
      .where(and(eq(offers.farmerId, farmerId), eq(offers.status, 'active'))),
    db
      .select({
        totalKg: sql<string>`coalesce(sum(${orders.confirmedWeightKg}), 0)::text`,
      })
      .from(orders)
      .where(and(eq(orders.farmerId, farmerId), eq(orders.status, 'completed'))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(farmerFollows)
      .where(eq(farmerFollows.farmerId, farmerId)),
    db
      .select({
        totalRatings: sql<number>`count(*)::int`,
        avgRating: sql<number>`coalesce(avg(${farmerReviews.rating}), 0)::float`,
        positiveCount: sql<number>`count(*) filter (where ${farmerReviews.rating} >= 4)::int`,
      })
      .from(farmerReviews)
      .where(eq(farmerReviews.farmerId, farmerId)),
  ])

  const store = storeRows[0]
  if (!store) return null

  const reviewStats = reviewStatsRows[0]
  const totalRatings = reviewStats?.totalRatings ?? 0
  const positiveCount = reviewStats?.positiveCount ?? 0
  const satisfactionPercent =
    totalRatings > 0 ? Math.round((positiveCount / totalRatings) * 100) : 0
  const averageRating = totalRatings > 0 ? Number((reviewStats?.avgRating ?? 0).toFixed(1)) : 0

  return {
    id: store.farmerId,
    farmName: store.storeName,
    farmerDisplayName: store.farmerName,
    farmerType: mapFarmerType(store.farmerType),
    isVerifiedFarmer: store.isVerifiedFarmer,
    areaName: store.areaName,
    avatarUrl: store.logoUrl ?? undefined,
    coverImageUrl: store.coverUrl ?? undefined,
    description: store.bio ?? '',
    publicPickupNotes: store.pickupInstructions ?? '',
    primaryCommodities: toCommodityCategories(store.primaryCommodities),
    joinedAt: store.joinedAt.toISOString(),
    stats: {
      averageRating,
      totalRatings,
      totalReviews: totalRatings,
      satisfactionPercent,
      totalDistributedKg: Number(distributedRows[0]?.totalKg ?? 0),
      followerCount: followerRows[0]?.count ?? 0,
      activeOffersCount: activeOffersRows[0]?.count ?? 0,
    },
    isFollowing: false,
    featuredOfferIds: featuredRows.map((row) => row.offerId),
  }
}

export async function isUserFollowingFarmer(userId: string, farmerId: string): Promise<boolean> {
  const db = getDb()
  const rows = await db
    .select({ farmerId: farmerFollows.farmerId })
    .from(farmerFollows)
    .where(and(eq(farmerFollows.userId, userId), eq(farmerFollows.farmerId, farmerId)))
    .limit(1)
  return Boolean(rows[0])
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
