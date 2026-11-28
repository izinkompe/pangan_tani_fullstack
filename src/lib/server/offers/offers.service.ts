import 'server-only'
import { and, eq, sql } from 'drizzle-orm'
import { revalidateTag } from 'next/cache'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { offerPhotos, offers, offerScheduleSlots, stockMovements } from '@/lib/db/schema'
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

export async function listFarmerOffers(farmerId: string): Promise<OwnerOfferDTO[]> {
  return findFarmerOffers(farmerId)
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
  const db = getDb()

  const createdId = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(offers)
      .values({
        farmerId: session.userId,
        farmId: body.farmId ?? null,
        commodityName: body.commodityName,
        category: body.category,
        condition: body.condition,
        status: body.status,
        description: body.description,
        pricePerKg: body.pricePerKg,
        minOrderKg: body.minOrderKg.toFixed(3),
        availableStockKg: body.availableStockKg.toFixed(3),
        harvestDate: new Date(body.harvestDate),
        orderDeadline: new Date(body.orderDeadline),
        pickupAddressArea: body.pickupAddressArea,
        pickupFullAddress: body.pickupFullAddress,
        latitude: body.latitude,
        longitude: body.longitude,
      })
      .returning({ id: offers.id })

    if (body.scheduleSlots.length > 0) {
      await tx.insert(offerScheduleSlots).values(
        body.scheduleSlots.map((slot) => ({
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
          objectKey: photo.objectKey,
          url: photo.url,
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
  await getFarmerOffer(session.userId, offerId)
  assertCanPublish(session, body.status)

  const db = getDb()
  await db.transaction(async (tx) => {
    await tx
      .update(offers)
      .set({
        farmId: body.farmId ?? null,
        commodityName: body.commodityName,
        category: body.category,
        condition: body.condition,
        status: body.status,
        description: body.description,
        pricePerKg: body.pricePerKg,
        minOrderKg: body.minOrderKg.toFixed(3),
        availableStockKg: body.availableStockKg.toFixed(3),
        harvestDate: new Date(body.harvestDate),
        orderDeadline: new Date(body.orderDeadline),
        pickupAddressArea: body.pickupAddressArea,
        pickupFullAddress: body.pickupFullAddress,
        latitude: body.latitude,
        longitude: body.longitude,
        updatedAt: new Date(),
      })
      .where(and(eq(offers.id, offerId), eq(offers.farmerId, session.userId)))

    await tx.delete(offerScheduleSlots).where(eq(offerScheduleSlots.offerId, offerId))
    if (body.scheduleSlots.length > 0) {
      await tx.insert(offerScheduleSlots).values(
        body.scheduleSlots.map((slot) => ({
          offerId,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isAvailable: slot.isAvailable,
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
      farmId: source.farmId,
      commodityName: `${source.commodityName} (Salinan)`,
      category: source.category,
      condition: source.condition,
      status: 'draft',
      description: source.description,
      pricePerKg: source.pricePerKg,
      minOrderKg: source.minOrderKg.toFixed(3),
      availableStockKg: source.availableStockKg.toFixed(3),
      harvestDate: new Date(source.harvestDate),
      orderDeadline: new Date(source.orderDeadline),
      pickupAddressArea: source.pickupAddressArea,
      pickupFullAddress: source.pickupFullAddress,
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
  await getFarmerOffer(farmerId, offerId)
  const db = getDb()

  await db.transaction(async (tx) => {
    const updated = await tx
      .update(offers)
      .set({
        availableStockKg: sql`${offers.availableStockKg} + ${body.deltaKg.toFixed(3)}::numeric`,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(offers.id, offerId),
          eq(offers.farmerId, farmerId),
          sql`${offers.availableStockKg} + ${body.deltaKg.toFixed(3)}::numeric >= 0`
        )
      )
      .returning({ id: offers.id })

    if (updated.length === 0) {
      throw new ApiError(400, 'Stok tersedia tidak boleh kurang dari 0 kg', 'INSUFFICIENT_STOCK')
    }

    await tx.insert(stockMovements).values({
      offerId,
      actorId: farmerId,
      type: 'adjustment',
      quantityKg: body.deltaKg.toFixed(3),
      reason: body.reason,
    })
  })

  await invalidateOfferCaches(offerId)
  return getFarmerOffer(farmerId, offerId)
}
