import 'server-only'
import { and, asc, desc, eq, gt, ilike, inArray, ne, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { offerPhotos, offers, offerScheduleSlots, userProfiles } from '@/lib/db/schema'
import type {
  OfferListQueryDTO,
  OfferScheduleSlotDTO,
  OwnerOfferDTO,
  PublicOfferDTO,
} from './offers.dto'
import { toOwnerOfferDTO, toPublicOfferDTO } from './offers.mapper'

const OFFER_SELECT = {
  id: offers.id,
  farmerId: offers.farmerId,
  farmerName: userProfiles.name,
  farmId: offers.farmId,
  harvestLotId: offers.harvestLotId,
  commodityName: offers.commodityName,
  category: offers.category,
  condition: offers.condition,
  conditionNote: offers.conditionNote,
  surplusReason: offers.surplusReason,
  estimatedPortionNote: offers.estimatedPortionNote,
  status: offers.status,
  description: offers.description,
  pricePerKg: offers.pricePerKg,
  minOrderKg: offers.minOrderKg,
  availableStockKg: offers.availableStockKg,
  reservedStockKg: offers.reservedStockKg,
  soldStockKg: offers.soldStockKg,
  unfitStockKg: offers.unfitStockKg,
  dynamicPriceRule: offers.dynamicPriceRule,
  dynamicPriceStartsAt: offers.dynamicPriceStartsAt,
  harvestDate: offers.harvestDate,
  orderDeadline: offers.orderDeadline,
  pickupAddressArea: offers.pickupAddressArea,
  pickupFullAddress: offers.pickupFullAddress,
  latitude: offers.latitude,
  longitude: offers.longitude,
  createdAt: offers.createdAt,
  updatedAt: offers.updatedAt,
}

async function hydrateOfferRelations(offerIds: string[]) {
  if (offerIds.length === 0) {
    return {
      slotsByOffer: new Map<string, OfferScheduleSlotDTO[]>(),
      photosByOffer: new Map<string, string[]>(),
    }
  }

  const db = getDb()
  const [slots, photos] = await Promise.all([
    db
      .select({
        id: offerScheduleSlots.id,
        offerId: offerScheduleSlots.offerId,
        date: offerScheduleSlots.date,
        startTime: offerScheduleSlots.startTime,
        endTime: offerScheduleSlots.endTime,
        isAvailable: offerScheduleSlots.isAvailable,
      })
      .from(offerScheduleSlots)
      .where(inArray(offerScheduleSlots.offerId, offerIds)),
    db
      .select({
        offerId: offerPhotos.offerId,
        url: offerPhotos.url,
        sortOrder: offerPhotos.sortOrder,
      })
      .from(offerPhotos)
      .where(inArray(offerPhotos.offerId, offerIds))
      .orderBy(asc(offerPhotos.sortOrder)),
  ])

  const slotsByOffer = new Map<string, OfferScheduleSlotDTO[]>()
  for (const slot of slots) {
    const list = slotsByOffer.get(slot.offerId) ?? []
    list.push({
      id: slot.id,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      isAvailable: slot.isAvailable,
    })
    slotsByOffer.set(slot.offerId, list)
  }

  const photosByOffer = new Map<string, string[]>()
  for (const photo of photos) {
    const list = photosByOffer.get(photo.offerId) ?? []
    list.push(photo.url)
    photosByOffer.set(photo.offerId, list)
  }

  return { slotsByOffer, photosByOffer }
}

export async function findPublicOffers(query: OfferListQueryDTO): Promise<PublicOfferDTO[]> {
  const db = getDb()
  const conditions = [eq(offers.status, 'active'), gt(offers.orderDeadline, new Date())]
  if (query.category && query.category !== 'semua') {
    conditions.push(eq(offers.category, query.category))
  }
  if (query.farmerId) {
    conditions.push(eq(offers.farmerId, query.farmerId))
  }
  if (query.q) {
    conditions.push(ilike(offers.commodityName, `%${query.q}%`))
  }

  const rows = await db
    .select(OFFER_SELECT)
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .where(and(...conditions))
    .orderBy(asc(offers.orderDeadline))
    .limit(query.limit)
    .offset(query.offset)

  const { slotsByOffer, photosByOffer } = await hydrateOfferRelations(rows.map((r) => r.id))
  return rows.map((row) => toPublicOfferDTO(row, slotsByOffer, photosByOffer))
}

export async function findExpiringOffers(limit = 12): Promise<PublicOfferDTO[]> {
  const db = getDb()
  const rows = await db
    .select(OFFER_SELECT)
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .where(
      and(
        eq(offers.status, 'active'),
        gt(offers.orderDeadline, new Date()),
        sql`${offers.availableStockKg} > 0`
      )
    )
    .orderBy(asc(offers.orderDeadline))
    .limit(limit)

  const { slotsByOffer, photosByOffer } = await hydrateOfferRelations(rows.map((r) => r.id))
  return rows.map((row) => toPublicOfferDTO(row, slotsByOffer, photosByOffer))
}

export async function findPublicOfferById(id: string): Promise<PublicOfferDTO | null> {
  const db = getDb()
  const rows = await db
    .select(OFFER_SELECT)
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .where(and(eq(offers.id, id), eq(offers.status, 'active')))
    .limit(1)

  const row = rows[0]
  if (!row) return null
  const { slotsByOffer, photosByOffer } = await hydrateOfferRelations([row.id])
  return toPublicOfferDTO(row, slotsByOffer, photosByOffer)
}

export async function findPublicOffersByIds(offerIds: string[]): Promise<PublicOfferDTO[]> {
  if (offerIds.length === 0) return []
  const uniqueIds = Array.from(new Set(offerIds))
  const db = getDb()
  const rows = await db
    .select(OFFER_SELECT)
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .where(and(inArray(offers.id, uniqueIds), ne(offers.status, 'draft')))

  const { slotsByOffer, photosByOffer } = await hydrateOfferRelations(rows.map((r) => r.id))
  const byId = new Map<string, PublicOfferDTO>()
  for (const row of rows) {
    byId.set(row.id, toPublicOfferDTO(row, slotsByOffer, photosByOffer))
  }

  return uniqueIds.flatMap((id) => {
    const offer = byId.get(id)
    return offer ? [offer] : []
  })
}

export async function findFarmerOffers(farmerId: string): Promise<OwnerOfferDTO[]> {
  const db = getDb()
  const rows = await db
    .select(OFFER_SELECT)
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .where(eq(offers.farmerId, farmerId))
    .orderBy(desc(offers.updatedAt))

  const { slotsByOffer, photosByOffer } = await hydrateOfferRelations(rows.map((r) => r.id))
  return rows.map((row) => toOwnerOfferDTO(row, slotsByOffer, photosByOffer))
}

export async function findOwnedOfferById(
  farmerId: string,
  offerId: string
): Promise<OwnerOfferDTO | null> {
  const db = getDb()
  const rows = await db
    .select(OFFER_SELECT)
    .from(offers)
    .innerJoin(userProfiles, eq(offers.farmerId, userProfiles.userId))
    .where(and(eq(offers.id, offerId), eq(offers.farmerId, farmerId)))
    .limit(1)

  const row = rows[0]
  if (!row) return null
  const { slotsByOffer, photosByOffer } = await hydrateOfferRelations([row.id])
  return toOwnerOfferDTO(row, slotsByOffer, photosByOffer)
}
