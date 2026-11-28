import 'server-only'
import { and, eq } from 'drizzle-orm'
import { revalidateTag } from 'next/cache'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  farmerBankAccounts,
  farmerFarms,
  farmerFeaturedOffers,
  farmerStores,
  offers,
} from '@/lib/db/schema'
import { buildKvKey, deleteKvKey } from '@/lib/server/cache/kv-cache'
import type {
  OwnerFarmerBankAccountDTO,
  OwnerFarmerFarmDTO,
  PublicFarmerStoreDTO,
  SaveFarmerFarmBodyDTO,
  ToggleFeaturedOfferBodyDTO,
  UpdateFarmerBankAccountBodyDTO,
  UpdateFarmerStoreBodyDTO,
} from './farmers.dto'
import {
  findFarmerBankAccount,
  findFarmerFarms,
  findOwnedFarm,
  findPublicFarmerStore,
} from './farmers.repository'

async function invalidateFarmerStoreCache(farmerId: string): Promise<void> {
  await deleteKvKey(buildKvKey('farmers', 'store', farmerId))
  revalidateTag(`farmer-store:${farmerId}`, 'max')
}

export async function getFarmerStoreSettings(farmerId: string): Promise<PublicFarmerStoreDTO> {
  const store = await findPublicFarmerStore(farmerId)
  if (!store) {
    throw new ApiError(404, 'Profil toko petani tidak ditemukan', 'NOT_FOUND')
  }
  return store
}

export async function updateFarmerStoreSettings(
  farmerId: string,
  body: UpdateFarmerStoreBodyDTO
): Promise<PublicFarmerStoreDTO> {
  const db = getDb()
  await db
    .update(farmerStores)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(farmerStores.farmerId, farmerId))

  await invalidateFarmerStoreCache(farmerId)
  return getFarmerStoreSettings(farmerId)
}

export async function toggleFarmerFeaturedOffer(
  farmerId: string,
  body: ToggleFeaturedOfferBodyDTO
): Promise<PublicFarmerStoreDTO> {
  const db = getDb()
  const owned = await db
    .select({ id: offers.id })
    .from(offers)
    .where(and(eq(offers.id, body.offerId), eq(offers.farmerId, farmerId)))
    .limit(1)

  if (!owned[0]) {
    throw new ApiError(404, 'Penawaran tidak ditemukan', 'NOT_FOUND')
  }

  if (body.featured) {
    await db
      .insert(farmerFeaturedOffers)
      .values({ farmerId, offerId: body.offerId })
      .onConflictDoNothing()
  } else {
    await db
      .delete(farmerFeaturedOffers)
      .where(
        and(
          eq(farmerFeaturedOffers.farmerId, farmerId),
          eq(farmerFeaturedOffers.offerId, body.offerId)
        )
      )
  }

  await invalidateFarmerStoreCache(farmerId)
  return getFarmerStoreSettings(farmerId)
}

export async function getFarmerBankAccount(farmerId: string): Promise<OwnerFarmerBankAccountDTO> {
  const account = await findFarmerBankAccount(farmerId)
  if (!account) {
    throw new ApiError(404, 'Rekening bank petani belum diatur', 'NOT_FOUND')
  }
  return account
}

export async function updateFarmerBankAccount(
  farmerId: string,
  body: UpdateFarmerBankAccountBodyDTO
): Promise<OwnerFarmerBankAccountDTO> {
  const db = getDb()
  const now = new Date()
  await db
    .insert(farmerBankAccounts)
    .values({
      farmerId,
      bankName: body.bankName,
      accountNumber: body.accountNumber,
      accountHolderName: body.accountHolderName,
      isVerified: false,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: farmerBankAccounts.farmerId,
      set: {
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        accountHolderName: body.accountHolderName,
        isVerified: false,
        updatedAt: now,
      },
    })

  return getFarmerBankAccount(farmerId)
}

export async function listFarmerFarms(farmerId: string): Promise<OwnerFarmerFarmDTO[]> {
  return findFarmerFarms(farmerId)
}

export async function getFarmerFarm(farmerId: string, farmId: string): Promise<OwnerFarmerFarmDTO> {
  const farm = await findOwnedFarm(farmerId, farmId)
  if (!farm) {
    throw new ApiError(404, 'Kebun tidak ditemukan', 'NOT_FOUND')
  }
  return farm
}

export async function createFarmerFarm(
  farmerId: string,
  body: SaveFarmerFarmBodyDTO
): Promise<OwnerFarmerFarmDTO> {
  const db = getDb()
  const [inserted] = await db
    .insert(farmerFarms)
    .values({
      farmerId,
      name: body.name,
      areaName: body.areaName,
      fullAddress: body.fullAddress,
      latitude: body.latitude,
      longitude: body.longitude,
      commodities: body.commodities,
      pickupNotes: body.pickupNotes ?? null,
      isPrimary: Boolean(body.isPrimary),
    })
    .returning({ id: farmerFarms.id })

  return getFarmerFarm(farmerId, inserted.id)
}

export async function updateFarmerFarm(
  farmerId: string,
  farmId: string,
  body: SaveFarmerFarmBodyDTO
): Promise<OwnerFarmerFarmDTO> {
  await getFarmerFarm(farmerId, farmId)
  const db = getDb()
  await db
    .update(farmerFarms)
    .set({
      name: body.name,
      areaName: body.areaName,
      fullAddress: body.fullAddress,
      latitude: body.latitude,
      longitude: body.longitude,
      commodities: body.commodities,
      pickupNotes: body.pickupNotes ?? null,
      isPrimary: Boolean(body.isPrimary),
      updatedAt: new Date(),
    })
    .where(and(eq(farmerFarms.id, farmId), eq(farmerFarms.farmerId, farmerId)))

  return getFarmerFarm(farmerId, farmId)
}
