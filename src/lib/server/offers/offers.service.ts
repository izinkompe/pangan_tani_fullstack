import 'server-only'
import { and, eq } from 'drizzle-orm'
import { revalidateTag } from 'next/cache'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  auditLogs,
  farmerFarms,
  harvestLots,
  offerPhotos,
  offers,
  offerScheduleSlots,
  stockMovements,
} from '@/lib/db/schema'
import { buildKvKey, deleteKvKey } from '@/lib/server/cache/kv-cache'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import type { AdjustOfferStockBodyDTO, OwnerOfferDTO, SaveFarmerOfferBodyDTO } from './offers.dto'
import { findFarmerOffers, findOwnedOfferById } from './offers.repository'

async function invalidateOfferCaches(offerId?: string): Promise<void> {
  const tasks: Promise<unknown>[] = [
    deleteKvKey(buildKvKey('offers', 'expiring-soon')),
    deleteKvKey(buildKvKey('offers', 'list', 'default')),
  ]
  if (offerId) {
    tasks.push(deleteKvKey(buildKvKey('offers', 'detail', offerId)))
  }
  await Promise.all(tasks)
  revalidateTag('offers', 'max')
}

function assertCanPublish(session: ServerSession, status: 'draft' | 'active'): void {
  if (status === 'active' && !session.isVerifiedFarmer) {
    throw new ApiError(
      403,
      'Akun petani belum terverifikasi. Simpan sebagai draf hingga verifikasi disetujui.',
      'FARMER_NOT_VERIFIED'
    )
  }
}

async function resolveOwnedActiveFarm(farmerId: string, farmId: string) {
  const db = getDb()
  const [farm] = await db
    .select({
      id: farmerFarms.id,
      areaName: farmerFarms.areaName,
      fullAddress: farmerFarms.fullAddress,
      latitude: farmerFarms.latitude,
      longitude: farmerFarms.longitude,
      status: farmerFarms.status,
    })
    .from(farmerFarms)
    .where(and(eq(farmerFarms.id, farmId), eq(farmerFarms.farmerId, farmerId)))
    .limit(1)

  if (!farm) {
    throw new ApiError(404, 'Kebun asal panen tidak ditemukan', 'NOT_FOUND')
  }
  if (farm.status === 'archived') {
    throw new ApiError(
      409,
      'Kebun yang diarsipkan tidak dapat dipilih untuk penawaran panen',
      'FARM_ARCHIVED'
    )
  }
  return farm
}

export async function listFarmerOffers(farmerId: string): Promise<OwnerOfferDTO[]> {
  return findFarmerOffers(farmerId)
}

type DbTransaction = Parameters<Parameters<ReturnType<typeof getDb>['transaction']>[0]>[0]

async function adjustHarvestLotAllocation(
  tx: DbTransaction,
  farmerId: string,
  lotId: string,
  deltaKg: number
): Promise<void> {
  if (Math.abs(deltaKg) <= 0.0001) return

  const [lot] = await tx
    .select()
    .from(harvestLots)
    .where(and(eq(harvestLots.id, lotId), eq(harvestLots.farmerId, farmerId)))
    .for('update')
    .limit(1)

  if (!lot) {
    throw new ApiError(404, 'Lot panen tidak ditemukan', 'NOT_FOUND')
  }

  const nextAllocated = Number(lot.allocatedKg) + deltaKg
  const totalHarvested = Number(lot.totalHarvestedKg)
  if (nextAllocated < -0.0001 || nextAllocated > totalHarvested + 0.0001) {
    throw new ApiError(
      409,
      'Alokasi melebihi sisa stok lot panen yang tersedia',
      'INSUFFICIENT_LOT_STOCK'
    )
  }

  await tx
    .update(harvestLots)
    .set({
      allocatedKg: Math.max(0, nextAllocated).toFixed(3),
      updatedAt: new Date(),
    })
    .where(and(eq(harvestLots.id, lotId), eq(harvestLots.farmerId, farmerId)))
}

export async function getFarmerOffer(farmerId: string, offerId: string): Promise<OwnerOfferDTO> {
  const offer = await findOwnedOfferById(farmerId, offerId)
  if (!offer) {
    throw new ApiError(404, 'Penawaran tidak ditemukan', 'NOT_FOUND')
  }
  return offer
}

export async function createFarmerOffer(
  session: ServerSession,
  body: SaveFarmerOfferBodyDTO
): Promise<OwnerOfferDTO> {
  assertCanPublish(session, body.status)
  const farm = await resolveOwnedActiveFarm(session.userId, body.farmId)
  const db = getDb()
  const now = new Date()

  const createdId = await db.transaction(async (tx) => {
    if (body.harvestLotId) {
      await adjustHarvestLotAllocation(tx, session.userId, body.harvestLotId, body.availableStockKg)
    }

    const [inserted] = await tx
      .insert(offers)
      .values({
        farmerId: session.userId,
        farmId: farm.id,
        harvestLotId: body.harvestLotId ?? null,
        commodityName: body.commodityName,
        category: body.category,
        condition: body.condition,
        conditionNote: body.conditionNote ?? null,
        surplusReason: body.surplusReason ?? null,
        estimatedPortionNote: body.estimatedPortionNote ?? null,
        status: body.status,
        description: body.description || body.surplusReason || body.commodityName,
        pricePerKg: body.pricePerKg,
        minOrderKg: body.minOrderKg.toFixed(3),
        availableStockKg: body.availableStockKg.toFixed(3),
        dynamicPriceRule: body.dynamicPriceRule ?? null,
        dynamicPriceStartsAt: body.dynamicPriceRule ? now : null,
        harvestDate: new Date(body.harvestDate),
        orderDeadline: new Date(body.orderDeadline),
        pickupAddressArea: farm.areaName,
        pickupFullAddress: farm.fullAddress,
        latitude: farm.latitude,
        longitude: farm.longitude,
      })
      .returning({ id: offers.id })

    if (body.pickupScheduleSlots.length > 0) {
      await tx.insert(offerScheduleSlots).values(
        body.pickupScheduleSlots.map((slot) => ({
          offerId: inserted.id,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isAvailable: slot.isAvailable,
        }))
      )
    }

    if (body.photos.length > 0) {
      await tx.insert(offerPhotos).values(
        body.photos.map((photo, index) => ({
          offerId: inserted.id,
          objectKey: photo,
          url: photo,
          sortOrder: index,
        }))
      )
    }

    return inserted.id
  })

  await invalidateOfferCaches(createdId)
  return getFarmerOffer(session.userId, createdId)
}

export async function updateFarmerOffer(
  session: ServerSession,
  offerId: string,
  body: SaveFarmerOfferBodyDTO
): Promise<OwnerOfferDTO> {
  const existing = await getFarmerOffer(session.userId, offerId)
  assertCanPublish(session, body.status)
  const farm = await resolveOwnedActiveFarm(session.userId, body.farmId)

  const db = getDb()
  const now = new Date()
  await db.transaction(async (tx) => {
    const prevLotId = existing.harvestLotId
    const nextLotId = body.harvestLotId
    if (prevLotId && prevLotId === nextLotId) {
      await adjustHarvestLotAllocation(
        tx,
        session.userId,
        prevLotId,
        body.availableStockKg - existing.availableStockKg
      )
    } else {
      if (prevLotId) {
        await adjustHarvestLotAllocation(tx, session.userId, prevLotId, -existing.availableStockKg)
      }
      if (nextLotId) {
        await adjustHarvestLotAllocation(tx, session.userId, nextLotId, body.availableStockKg)
      }
    }

    await tx
      .update(offers)
      .set({
        farmId: farm.id,
        harvestLotId: nextLotId ?? null,
        commodityName: body.commodityName,
        category: body.category,
        condition: body.condition,
        conditionNote: body.conditionNote ?? null,
        surplusReason: body.surplusReason ?? null,
        estimatedPortionNote: body.estimatedPortionNote ?? null,
        status: body.status,
        description: body.description || body.surplusReason || body.commodityName,
        pricePerKg: body.pricePerKg,
        minOrderKg: body.minOrderKg.toFixed(3),
        availableStockKg: body.availableStockKg.toFixed(3),
        dynamicPriceRule: body.dynamicPriceRule ?? null,
        dynamicPriceStartsAt: body.dynamicPriceRule
          ? existing.dynamicPriceStartsAt
            ? new Date(existing.dynamicPriceStartsAt)
            : now
          : null,
        harvestDate: new Date(body.harvestDate),
        orderDeadline: new Date(body.orderDeadline),
        pickupAddressArea: farm.areaName,
        pickupFullAddress: farm.fullAddress,
        latitude: farm.latitude,
        longitude: farm.longitude,
        updatedAt: now,
      })
      .where(and(eq(offers.id, offerId), eq(offers.farmerId, session.userId)))

    await tx.delete(offerScheduleSlots).where(eq(offerScheduleSlots.offerId, offerId))
    if (body.pickupScheduleSlots.length > 0) {
      await tx.insert(offerScheduleSlots).values(
        body.pickupScheduleSlots.map((slot) => ({
          offerId,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isAvailable: slot.isAvailable,
        }))
      )
    }

    await tx.delete(offerPhotos).where(eq(offerPhotos.offerId, offerId))
    if (body.photos.length > 0) {
      await tx.insert(offerPhotos).values(
        body.photos.map((photo, index) => ({
          offerId,
          objectKey: photo,
          url: photo,
          sortOrder: index,
        }))
      )
    }
  })

  await invalidateOfferCaches(offerId)
  return getFarmerOffer(session.userId, offerId)
}

export async function closeFarmerOffer(farmerId: string, offerId: string): Promise<OwnerOfferDTO> {
  await getFarmerOffer(farmerId, offerId)
  const db = getDb()
  await db
    .update(offers)
    .set({ status: 'closed', updatedAt: new Date() })
    .where(and(eq(offers.id, offerId), eq(offers.farmerId, farmerId)))

  await invalidateOfferCaches(offerId)
  return getFarmerOffer(farmerId, offerId)
}

export async function duplicateFarmerOffer(
  farmerId: string,
  offerId: string
): Promise<OwnerOfferDTO> {
  const source = await getFarmerOffer(farmerId, offerId)
  const db = getDb()

  const [inserted] = await db
    .insert(offers)
    .values({
      farmerId,
      farmId: source.farmId ?? null,
      commodityName: `${source.commodityName} (Salinan)`,
      category: source.category,
      condition: source.condition,
      conditionNote: source.conditionNote ?? null,
      surplusReason: source.surplusReason ?? null,
      estimatedPortionNote: source.estimatedPortionNote ?? null,
      status: 'draft',
      description: source.description,
      pricePerKg: source.pricePerKg,
      minOrderKg: source.minOrderKg.toFixed(3),
      availableStockKg: source.availableStockKg.toFixed(3),
      dynamicPriceRule: source.dynamicPriceRule ?? null,
      harvestDate: new Date(source.harvestDate),
      orderDeadline: new Date(source.orderDeadline),
      pickupAddressArea: source.pickupAddressArea,
      pickupFullAddress: source.pickupAddressFull,
      latitude: source.latitude,
      longitude: source.longitude,
    })
    .returning({ id: offers.id })

  return getFarmerOffer(farmerId, inserted.id)
}

export async function adjustFarmerOfferStock(
  farmerId: string,
  offerId: string,
  body: AdjustOfferStockBodyDTO
): Promise<OwnerOfferDTO> {
  const existing = await getFarmerOffer(farmerId, offerId)
  const unfitDelta = body.unfitDeltaKg ?? 0
  const nextUnfit = existing.unfitStockKg + unfitDelta
  const deltaKg = body.availableStockKg - existing.availableStockKg
  const netLotDelta = deltaKg + unfitDelta
  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    if (existing.harvestLotId && Math.abs(netLotDelta) > 0.0001) {
      await adjustHarvestLotAllocation(tx, farmerId, existing.harvestLotId, netLotDelta)
    }

    const nextStatus = body.closeOffer
      ? 'closed'
      : existing.status === 'closed' || existing.status === 'expired'
        ? existing.status
        : existing.status

    const [updated] = await tx
      .update(offers)
      .set({
        availableStockKg: body.availableStockKg.toFixed(3),
        unfitStockKg: nextUnfit.toFixed(3),
        condition: body.condition,
        conditionNote: body.conditionNote ?? null,
        status: nextStatus,
        updatedAt: now,
      })
      .where(and(eq(offers.id, offerId), eq(offers.farmerId, farmerId)))
      .returning({ id: offers.id })

    if (!updated) {
      throw new ApiError(404, 'Penawaran tidak ditemukan', 'NOT_FOUND')
    }

    if (unfitDelta > 0) {
      await tx.insert(stockMovements).values({
        offerId,
        actorId: farmerId,
        type: 'discarded',
        quantityKg: (-unfitDelta).toFixed(3),
        reason: body.conditionNote ?? 'Stok ditandai tidak layak jual oleh petani',
      })
    }

    if (Math.abs(netLotDelta) > 0.0001 || unfitDelta === 0) {
      await tx.insert(stockMovements).values({
        offerId,
        actorId: farmerId,
        type: 'adjustment',
        quantityKg: netLotDelta.toFixed(3),
        reason: body.conditionNote ?? 'Koreksi stok dan kondisi penawaran oleh petani',
      })
    }

    await tx.insert(auditLogs).values({
      actorId: farmerId,
      action: 'offer.stock.adjusted',
      targetType: 'offer',
      targetId: offerId,
      beforeState: {
        availableStockKg: existing.availableStockKg,
        unfitStockKg: existing.unfitStockKg,
        condition: existing.condition,
        status: existing.status,
      },
      afterState: {
        availableStockKg: body.availableStockKg,
        unfitStockKg: nextUnfit,
        condition: body.condition,
        status: nextStatus,
      },
    })
  })

  await invalidateOfferCaches(offerId)
  return getFarmerOffer(farmerId, offerId)
}
