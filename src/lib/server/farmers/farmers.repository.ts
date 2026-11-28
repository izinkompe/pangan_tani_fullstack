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
import type {
  OwnerFarmerBankAccountDTO,
  OwnerFarmerFarmDTO,
  PublicFarmerStoreDTO,
} from './farmers.dto'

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

export async function findFarmerFarms(farmerId: string): Promise<OwnerFarmerFarmDTO[]> {
  const db = getDb()
  return db
    .select({
      id: farmerFarms.id,
      name: farmerFarms.name,
      areaName: farmerFarms.areaName,
      fullAddress: farmerFarms.fullAddress,
      latitude: farmerFarms.latitude,
      longitude: farmerFarms.longitude,
      commodities: farmerFarms.commodities,
      pickupNotes: farmerFarms.pickupNotes,
      isPrimary: farmerFarms.isPrimary,
    })
    .from(farmerFarms)
    .where(eq(farmerFarms.farmerId, farmerId))
    .orderBy(desc(farmerFarms.isPrimary), desc(farmerFarms.updatedAt))
}

export async function findOwnedFarm(
  farmerId: string,
  farmId: string
): Promise<OwnerFarmerFarmDTO | null> {
  const db = getDb()
  const rows = await db
    .select({
      id: farmerFarms.id,
      name: farmerFarms.name,
      areaName: farmerFarms.areaName,
      fullAddress: farmerFarms.fullAddress,
      latitude: farmerFarms.latitude,
      longitude: farmerFarms.longitude,
      commodities: farmerFarms.commodities,
      pickupNotes: farmerFarms.pickupNotes,
      isPrimary: farmerFarms.isPrimary,
    })
    .from(farmerFarms)
    .where(and(eq(farmerFarms.id, farmId), eq(farmerFarms.farmerId, farmerId)))
    .limit(1)
  return rows[0] ?? null
}
