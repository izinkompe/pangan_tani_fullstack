import 'server-only'
import { and, eq, inArray } from 'drizzle-orm'
import { revalidateTag } from 'next/cache'
import { ApiError } from '@/lib/api/errors'
import { maskBankAccountNumber } from '@/lib/auth/mask-bank-account'
import { getDb } from '@/lib/db'
import {
  auditLogs,
  farmerBankAccounts,
  farmerFarms,
  farmerFeaturedOffers,
  farmerStores,
  offers,
  orders,
} from '@/lib/db/schema'
import { buildKvKey, deleteKvKey } from '@/lib/server/cache/kv-cache'
import type {
  OwnerFarmerBankAccountDTO,
  OwnerFarmerFarmDTO,
  OwnerFarmerStoreDTO,
  SaveFarmerFarmBodyDTO,
  ToggleFeaturedOfferBodyDTO,
  UpdateFarmerBankAccountBodyDTO,
  UpdateFarmerStoreBodyDTO,
} from './farmers.dto'
import {
  findFarmerBankAccount,
  findFarmerFarms,
  findOwnedFarm,
  findOwnerFarmerStore,
} from './farmers.repository'

async function invalidateFarmerStoreCache(farmerId: string): Promise<void> {
  await Promise.all([
    deleteKvKey(buildKvKey('farmers', 'store', farmerId)),
    deleteKvKey(buildKvKey('farmers', 'store-v2', farmerId)),
  ])
  revalidateTag(`farmer-store:${farmerId}`, 'max')
}

export async function getFarmerStoreSettings(farmerId: string): Promise<OwnerFarmerStoreDTO> {
  const store = await findOwnerFarmerStore(farmerId)
  if (!store) {
    throw new ApiError(404, 'Profil toko petani tidak ditemukan', 'NOT_FOUND')
  }
  return store
}

export async function updateFarmerStoreSettings(
  farmerId: string,
  body: UpdateFarmerStoreBodyDTO
): Promise<OwnerFarmerStoreDTO> {
  const db = getDb()
  const updates: Partial<typeof farmerStores.$inferInsert> = {
    updatedAt: new Date(),
  }

  if (body.storeName !== undefined) updates.storeName = body.storeName
  if (body.description !== undefined) updates.bio = body.description
  if (body.publicPickupNotes !== undefined) updates.pickupInstructions = body.publicPickupNotes
  if (body.primaryCommodities !== undefined) updates.primaryCommodities = body.primaryCommodities
  if (body.logoImage !== undefined) updates.logoUrl = body.logoImage
  if (body.coverImage !== undefined) updates.coverUrl = body.coverImage

  await db.update(farmerStores).set(updates).where(eq(farmerStores.farmerId, farmerId))

  await invalidateFarmerStoreCache(farmerId)
  return getFarmerStoreSettings(farmerId)
}

export async function toggleFarmerFeaturedOffer(
  farmerId: string,
  body: ToggleFeaturedOfferBodyDTO
): Promise<OwnerFarmerStoreDTO> {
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

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        bankName: farmerBankAccounts.bankName,
        accountNumber: farmerBankAccounts.accountNumber,
        accountHolderName: farmerBankAccounts.accountHolderName,
      })
      .from(farmerBankAccounts)
      .where(eq(farmerBankAccounts.farmerId, farmerId))
      .limit(1)

    await tx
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

    await tx.insert(auditLogs).values({
      actorId: farmerId,
      action: 'farmer:update_bank_account',
      targetType: 'farmer_bank_account',
      targetId: farmerId,
      beforeState: existing
        ? {
            bankName: existing.bankName,
            accountHolderName: existing.accountHolderName,
            accountNumberMasked: maskBankAccountNumber(existing.accountNumber),
          }
        : null,
      afterState: {
        bankName: body.bankName,
        accountHolderName: body.accountHolderName,
        accountNumberMasked: maskBankAccountNumber(body.accountNumber),
      },
    })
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
      latitude: body.latitude ?? 0,
      longitude: body.longitude ?? 0,
      commodities: body.primaryCommodities,
      pickupNotes: body.pickupNotes ?? null,
      status: body.status ?? 'active',
      isPrimary: Boolean(body.isPrimary),
    })
    .returning({ id: farmerFarms.id })

  return getFarmerFarm(farmerId, inserted.id)
}

async function assertFarmHasNoActiveItems(farmerId: string, farmId: string): Promise<void> {
  const db = getDb()
  const [activeOfferRows, activeOrderRows] = await Promise.all([
    db
      .select({ id: offers.id })
      .from(offers)
      .where(
        and(eq(offers.farmerId, farmerId), eq(offers.farmId, farmId), eq(offers.status, 'active'))
      )
      .limit(1),
    db
      .select({ id: orders.id })
      .from(orders)
      .innerJoin(offers, eq(orders.offerId, offers.id))
      .where(
        and(
          eq(offers.farmerId, farmerId),
          eq(offers.farmId, farmId),
          inArray(orders.status, ['processing', 'ready_for_pickup', 'disputed'])
        )
      )
      .limit(1),
  ])

  if (activeOfferRows[0] || activeOrderRows[0]) {
    throw new ApiError(
      409,
      'Kebun tidak dapat diarsipkan karena masih memiliki penawaran atau pesanan aktif',
      'FARM_HAS_ACTIVE_ITEMS'
    )
  }
}

export async function updateFarmerFarm(
  farmerId: string,
  farmId: string,
  body: SaveFarmerFarmBodyDTO
): Promise<OwnerFarmerFarmDTO> {
  const existing = await getFarmerFarm(farmerId, farmId)
  if (body.status === 'archived') {
    await assertFarmHasNoActiveItems(farmerId, farmId)
  }

  const db = getDb()
  await db
    .update(farmerFarms)
    .set({
      name: body.name,
      areaName: body.areaName,
      fullAddress: body.fullAddress,
      latitude: body.latitude ?? existing.latitude ?? 0,
      longitude: body.longitude ?? existing.longitude ?? 0,
      commodities: body.primaryCommodities,
      pickupNotes: body.pickupNotes ?? null,
      status: body.status ?? existing.status,
      isPrimary: Boolean(body.isPrimary),
      updatedAt: new Date(),
    })
    .where(and(eq(farmerFarms.id, farmId), eq(farmerFarms.farmerId, farmerId)))

  return getFarmerFarm(farmerId, farmId)
}
