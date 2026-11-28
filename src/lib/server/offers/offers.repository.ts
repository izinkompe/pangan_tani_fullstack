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

interface OfferRow {
  id: string
  farmerId: string
  farmerName: string
  farmId: string | null
  commodityName: string
  category: string
  condition: PublicOfferDTO['condition']
  status: PublicOfferDTO['status']
  description: string
  pricePerKg: number
  minOrderKg: string
  availableStockKg: string
  reservedStockKg: string
  soldStockKg: string
  harvestDate: Date
  orderDeadline: Date
  pickupAddressArea: string
  pickupFullAddress: string
  latitude: number
  longitude: number
}

const OFFER_SELECT = {
  id: offers.id,
  farmerId: offers.farmerId,
  farmerName: userProfiles.name,
  farmId: offers.farmId,
  commodityName: offers.commodityName,
  category: offers.category,
  condition: offers.condition,
  status: offers.status,
  description: offers.description,
  pricePerKg: offers.pricePerKg,
  minOrderKg: offers.minOrderKg,
  availableStockKg: offers.availableStockKg,
  reservedStockKg: offers.reservedStockKg,
  soldStockKg: offers.soldStockKg,
  harvestDate: offers.harvestDate,
  orderDeadline: offers.orderDeadline,
  pickupAddressArea: offers.pickupAddressArea,
  pickupFullAddress: offers.pickupFullAddress,
  latitude: offers.latitude,
  longitude: offers.longitude,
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

function toPublicOfferDTO(
  row: OfferRow,
  slotsByOffer: Map<string, OfferScheduleSlotDTO[]>,
  photosByOffer: Map<string, string[]>
): PublicOfferDTO {
  return {
    id: row.id,
    farmerId: row.farmerId,
    farmerName: row.farmerName,
    commodityName: row.commodityName,
    category: row.category,
    condition: row.condition,
    status: row.status,
    description: row.description,
    pricePerKg: row.pricePerKg,
    minOrderKg: Number(row.minOrderKg),
    availableStockKg: Number(row.availableStockKg),
    harvestDate: row.harvestDate.toISOString(),
    orderDeadline: row.orderDeadline.toISOString(),
    pickupAddressArea: row.pickupAddressArea,
    pickupFullAddress: row.pickupFullAddress,
    latitude: row.latitude,
    longitude: row.longitude,
    photos: photosByOffer.get(row.id) ?? [],
    pickupScheduleSlots: slotsByOffer.get(row.id) ?? [],
  }
}

function toOwnerOfferDTO(
  row: OfferRow,
  slotsByOffer: Map<string, OfferScheduleSlotDTO[]>,
  photosByOffer: Map<string, string[]>
): OwnerOfferDTO {
  return {
    ...toPublicOfferDTO(row, slotsByOffer, photosByOffer),
    farmId: row.farmId,
    reservedStockKg: Number(row.reservedStockKg),
    soldStockKg: Number(row.soldStockKg),
  }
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
