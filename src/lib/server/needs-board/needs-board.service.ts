import 'server-only'
import { and, desc, eq } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { needRequests, needResponses } from '@/lib/db/schema'
import type { ServerSession } from '@/lib/server/http/auth-guard'
import { emitNotifications } from '@/lib/server/notifications/notifications.service'
import type {
  CreateNeedBodyDTO,
  SaveNeedResponseBodyDTO,
  UpdateNeedStatusBodyDTO,
} from './needs-board.dto'

export async function listNeedRequests() {
  const db = getDb()
  const rows = await db
    .select({
      id: needRequests.id,
      buyerId: needRequests.buyerId,
      commodityName: needRequests.commodityName,
      category: needRequests.category,
      quantityKg: needRequests.quantityKg,
      maxPricePerKg: needRequests.maxPricePerKg,
      areaName: needRequests.areaName,
      neededBy: needRequests.neededBy,
      notes: needRequests.notes,
      status: needRequests.status,
      createdAt: needRequests.createdAt,
    })
    .from(needRequests)
    .orderBy(desc(needRequests.createdAt))

  return rows.map((row) => ({
    ...row,
    quantityKg: Number(row.quantityKg),
    neededBy: row.neededBy.toISOString(),
    createdAt: row.createdAt.toISOString(),
  }))
}

export async function createNeedRequest(buyerId: string, body: CreateNeedBodyDTO) {
  const db = getDb()
  const [created] = await db
    .insert(needRequests)
    .values({
      buyerId,
      commodityName: body.commodityName,
      category: body.category,
      quantityKg: body.quantityKg.toFixed(3),
      maxPricePerKg: body.maxPricePerKg ?? null,
      areaName: body.areaName,
      neededBy: new Date(body.neededBy),
      notes: body.notes ?? null,
    })
    .returning({ id: needRequests.id })

  return created
}

export async function updateNeedStatus(
  buyerId: string,
  needId: string,
  body: UpdateNeedStatusBodyDTO
) {
  const db = getDb()
  const [updated] = await db
    .update(needRequests)
    .set({ status: body.status, updatedAt: new Date() })
    .where(and(eq(needRequests.id, needId), eq(needRequests.buyerId, buyerId)))
    .returning({ id: needRequests.id, status: needRequests.status })

  if (!updated) {
    throw new ApiError(404, 'Kebutuhan tidak ditemukan', 'NOT_FOUND')
  }
  return updated
}

export async function createNeedResponse(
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

  const [created] = await db
    .insert(needResponses)
    .values({
      needRequestId: needId,
      farmerId: session.userId,
      offerId: body.offerId,
      offeredQuantityKg: body.offeredQuantityKg.toFixed(3),
      pricePerKg: body.pricePerKg,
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

  return created
}

export async function deleteNeedResponse(farmerId: string, needId: string, responseId: string) {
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
  return deleted
}
