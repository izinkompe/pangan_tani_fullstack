import 'server-only'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { farmerProfiles, needRequests, needResponses, offers, userProfiles } from '@/lib/db/schema'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import type { NeedRequest, NeedResponse } from '@/types/api/needs-board'
import type {
  CreateNeedBodyDTO,
  SaveNeedResponseBodyDTO,
  UpdateNeedStatusBodyDTO,
} from './needs-board.dto'

async function fetchNeedRequests(needId?: string): Promise<NeedRequest[]> {
  const db = getDb()
  const baseQuery = db
    .select({
      id: needRequests.id,
      buyerId: needRequests.buyerId,
      buyerName: userProfiles.name,
      organization: userProfiles.organization,
      commodityName: needRequests.commodityName,
      category: needRequests.category,
      quantityKg: needRequests.quantityKg,
      maxPricePerKg: needRequests.maxPricePerKg,
      areaName: needRequests.areaName,
      neededBy: needRequests.neededBy,
      notes: needRequests.notes,
      status: needRequests.status,
      createdAt: needRequests.createdAt,
      updatedAt: needRequests.updatedAt,
    })
    .from(needRequests)
    .innerJoin(userProfiles, eq(needRequests.buyerId, userProfiles.userId))

  const rows = needId
    ? await baseQuery.where(eq(needRequests.id, needId)).limit(1)
    : await baseQuery.orderBy(desc(needRequests.createdAt))

  if (rows.length === 0) {
    return []
  }

  const needIds = rows.map((row) => row.id)
  const responseRows = await db
    .select({
      id: needResponses.id,
      needRequestId: needResponses.needRequestId,
      farmerId: needResponses.farmerId,
      farmName: farmerProfiles.farmName,
      farmerUserName: userProfiles.name,
      offerId: needResponses.offerId,
      offeredQuantityKg: needResponses.offeredQuantityKg,
      pricePerKg: needResponses.pricePerKg,
      offerHarvestDate: offers.harvestDate,
      message: needResponses.message,
      createdAt: needResponses.createdAt,
    })
    .from(needResponses)
    .innerJoin(userProfiles, eq(needResponses.farmerId, userProfiles.userId))
    .leftJoin(farmerProfiles, eq(needResponses.farmerId, farmerProfiles.farmerId))
    .leftJoin(offers, eq(needResponses.offerId, offers.id))
    .where(inArray(needResponses.needRequestId, needIds))
    .orderBy(desc(needResponses.createdAt))

  const responsesByNeed = new Map<string, NeedResponse[]>()
  for (const resp of responseRows) {
    const list = responsesByNeed.get(resp.needRequestId) ?? []
    list.push({
      id: resp.id,
      farmerId: resp.farmerId,
      farmerName: resp.farmName ?? resp.farmerUserName,
      offerId: resp.offerId,
      offeredQuantityKg: Number(resp.offeredQuantityKg),
      offeredPricePerKg: resp.pricePerKg,
      availableDate: (resp.offerHarvestDate ?? resp.createdAt).toISOString().slice(0, 10),
      message: resp.message ?? undefined,
      createdAt: resp.createdAt.toISOString(),
    })
    responsesByNeed.set(resp.needRequestId, list)
  }

  return rows.map((row) => {
    const responses = responsesByNeed.get(row.id) ?? []
    const fulfilledQuantityKg =
      Math.round(responses.reduce((sum, item) => sum + item.offeredQuantityKg, 0) * 1000) / 1000
    return {
      id: row.id,
      buyerId: row.buyerId,
      buyerName: row.buyerName,
      organization: row.organization ?? undefined,
      commodityName: row.commodityName,
      category: row.category,
      neededQuantityKg: Number(row.quantityKg),
      maxPricePerKg: row.maxPricePerKg ?? undefined,
      fulfilledQuantityKg,
      targetDate: row.neededBy.toISOString().slice(0, 10),
      targetArea: row.areaName,
      notes: row.notes ?? undefined,
      status: row.status,
      responses,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }
  })
}

async function getNeedRequestOrThrow(needId: string): Promise<NeedRequest> {
  const [item] = await fetchNeedRequests(needId)
  if (!item) {
    throw new ApiError(404, 'Kebutuhan tidak ditemukan', 'NOT_FOUND')
  }
  return item
}

async function validateFarmerOfferForNeed(
  session: ServerSession,
  needId: string,
  body: SaveNeedResponseBodyDTO
) {
  if (!session.isVerifiedFarmer) {
    throw new ApiError(
      403,
      'Hanya petani terverifikasi yang dapat merespons papan kebutuhan',
      'FARMER_NOT_VERIFIED'
    )
  }

  const db = getDb()
  const [need] = await db
    .select({
      id: needRequests.id,
      buyerId: needRequests.buyerId,
      commodityName: needRequests.commodityName,
    })
    .from(needRequests)
    .where(and(eq(needRequests.id, needId), eq(needRequests.status, 'open')))
    .limit(1)

  if (!need) {
    throw new ApiError(404, 'Kebutuhan tidak ditemukan atau sudah ditutup', 'NOT_FOUND')
  }

  const [ownedOffer] = await db
    .select({
      id: offers.id,
      status: offers.status,
      availableStockKg: offers.availableStockKg,
    })
    .from(offers)
    .where(and(eq(offers.id, body.offerId), eq(offers.farmerId, session.userId)))
    .limit(1)

  if (!ownedOffer) {
    throw new ApiError(404, 'Penawaran tidak ditemukan untuk akun petani Anda', 'OFFER_NOT_FOUND')
  }
  if (ownedOffer.status !== 'active') {
    throw new ApiError(
      409,
      'Pilih penawaran yang berstatus aktif untuk menanggapi kebutuhan',
      'OFFER_NOT_ACTIVE'
    )
  }
  if (Number(ownedOffer.availableStockKg) + 0.0001 < body.offeredQuantityKg) {
    throw new ApiError(
      409,
      'Jumlah yang ditawarkan melebihi stok tersedia pada penawaran terpilih',
      'INSUFFICIENT_OFFER_STOCK'
    )
  }

  return need
}

export async function listNeedRequests(): Promise<NeedRequest[]> {
  return fetchNeedRequests()
}

export async function createNeedRequest(
  buyerId: string,
  body: CreateNeedBodyDTO
): Promise<NeedRequest> {
  const db = getDb()
  const [created] = await db
    .insert(needRequests)
    .values({
      buyerId,
      commodityName: body.commodityName,
      category: body.category,
      quantityKg: body.neededQuantityKg.toFixed(3),
      maxPricePerKg: body.maxPricePerKg ?? null,
      areaName: body.targetArea,
      neededBy: new Date(`${body.targetDate}T00:00:00.000Z`),
      notes: body.notes ?? null,
    })
    .returning({ id: needRequests.id })

  return getNeedRequestOrThrow(created.id)
}

export async function updateNeedStatus(
  buyerId: string,
  needId: string,
  body: UpdateNeedStatusBodyDTO
): Promise<NeedRequest> {
  const db = getDb()
  const [updated] = await db
    .update(needRequests)
    .set({ status: body.status, updatedAt: new Date() })
    .where(and(eq(needRequests.id, needId), eq(needRequests.buyerId, buyerId)))
    .returning({ id: needRequests.id })

  if (!updated) {
    throw new ApiError(404, 'Kebutuhan tidak ditemukan', 'NOT_FOUND')
  }
  return getNeedRequestOrThrow(updated.id)
}

export async function createNeedResponse(
  session: ServerSession,
  needId: string,
  body: SaveNeedResponseBodyDTO
): Promise<NeedRequest> {
  const need = await validateFarmerOfferForNeed(session, needId, body)
  const db = getDb()

  const [created] = await db
    .insert(needResponses)
    .values({
      needRequestId: needId,
      farmerId: session.userId,
      offerId: body.offerId,
      offeredQuantityKg: body.offeredQuantityKg.toFixed(3),
      pricePerKg: body.offeredPricePerKg,
      message: body.message ?? null,
    })
    .returning({ id: needResponses.id })

  await emitNotifications([
    {
      userId: need.buyerId,
      eventKey: `need:response:${created.id}`,
      type: 'matched_offer',
      title: 'Ada penawaran baru untuk kebutuhan Anda',
      message: `Petani merespons kebutuhan ${need.commodityName} Anda.`,
      href: '/papan-kebutuhan',
    },
  ])

  return getNeedRequestOrThrow(needId)
}

export async function updateNeedResponse(
  session: ServerSession,
  needId: string,
  responseId: string,
  body: SaveNeedResponseBodyDTO
): Promise<NeedRequest> {
  await validateFarmerOfferForNeed(session, needId, body)
  const db = getDb()

  const [updated] = await db
    .update(needResponses)
    .set({
      offerId: body.offerId,
      offeredQuantityKg: body.offeredQuantityKg.toFixed(3),
      pricePerKg: body.offeredPricePerKg,
      message: body.message ?? null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(needResponses.id, responseId),
        eq(needResponses.needRequestId, needId),
        eq(needResponses.farmerId, session.userId)
      )
    )
    .returning({ id: needResponses.id })

  if (!updated) {
    throw new ApiError(404, 'Respons kebutuhan tidak ditemukan', 'NOT_FOUND')
  }

  return getNeedRequestOrThrow(needId)
}

export async function deleteNeedResponse(
  farmerId: string,
  needId: string,
  responseId: string
): Promise<NeedRequest> {
  const db = getDb()
  const [deleted] = await db
    .delete(needResponses)
    .where(
      and(
        eq(needResponses.id, responseId),
        eq(needResponses.needRequestId, needId),
        eq(needResponses.farmerId, farmerId)
      )
    )
    .returning({ id: needResponses.id })

  if (!deleted) {
    throw new ApiError(404, 'Respons kebutuhan tidak ditemukan', 'NOT_FOUND')
  }
  return getNeedRequestOrThrow(needId)
}
