import 'server-only'
import { and, desc, eq } from 'drizzle-orm'

import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import { auditLogs, farmerFarms, harvestLots, offers } from '@/lib/db/schema'
import { type HarvestLotDTO, type SaveHarvestLotBodyDTO, toHarvestLotDTO } from './harvest-lots.dto'

const HARVEST_LOT_SELECT = {
  id: harvestLots.id,
  farmerId: harvestLots.farmerId,
  farmId: harvestLots.farmId,
  farmName: farmerFarms.name,
  commodityName: harvestLots.commodityName,
  category: harvestLots.category,
  condition: harvestLots.condition,
  harvestDate: harvestLots.harvestDate,
  totalHarvestedKg: harvestLots.totalHarvestedKg,
  allocatedKg: harvestLots.allocatedKg,
  notes: harvestLots.notes,
  createdAt: harvestLots.createdAt,
  updatedAt: harvestLots.updatedAt,
}

async function resolveOptionalOwnedFarm(farmerId: string, farmId?: string) {
  if (!farmId) return null
  const db = getDb()
  const [farm] = await db
    .select({ id: farmerFarms.id, status: farmerFarms.status })
    .from(farmerFarms)
    .where(and(eq(farmerFarms.id, farmId), eq(farmerFarms.farmerId, farmerId)))
    .limit(1)

  if (!farm) {
    throw new ApiError(404, 'Kebun tidak ditemukan', 'NOT_FOUND')
  }
  if (farm.status !== 'active') {
    throw new ApiError(400, 'Kebun sudah diarsipkan dan tidak bisa dipilih', 'FARM_ARCHIVED')
  }
  return farm.id
}

export async function listFarmerHarvestLots(farmerId: string): Promise<HarvestLotDTO[]> {
  const db = getDb()
  const rows = await db
    .select(HARVEST_LOT_SELECT)
    .from(harvestLots)
    .leftJoin(farmerFarms, eq(harvestLots.farmId, farmerFarms.id))
    .where(eq(harvestLots.farmerId, farmerId))
    .orderBy(desc(harvestLots.harvestDate), desc(harvestLots.createdAt))

  return rows.map(toHarvestLotDTO)
}

export async function getFarmerHarvestLot(farmerId: string, lotId: string): Promise<HarvestLotDTO> {
  const db = getDb()
  const [row] = await db
    .select(HARVEST_LOT_SELECT)
    .from(harvestLots)
    .leftJoin(farmerFarms, eq(harvestLots.farmId, farmerFarms.id))
    .where(and(eq(harvestLots.id, lotId), eq(harvestLots.farmerId, farmerId)))
    .limit(1)

  if (!row) {
    throw new ApiError(404, 'Lot panen tidak ditemukan', 'NOT_FOUND')
  }
  return toHarvestLotDTO(row)
}

export async function createFarmerHarvestLot(
  farmerId: string,
  body: SaveHarvestLotBodyDTO
): Promise<HarvestLotDTO> {
  const farmId = await resolveOptionalOwnedFarm(farmerId, body.farmId)
  const db = getDb()
  const [inserted] = await db
    .insert(harvestLots)
    .values({
      farmerId,
      farmId,
      commodityName: body.commodityName,
      category: body.category,
      condition: body.condition,
      harvestDate: new Date(body.harvestDate),
      totalHarvestedKg: body.totalHarvestedKg.toFixed(3),
      allocatedKg: '0.000',
      notes: body.notes ?? null,
    })
    .returning({ id: harvestLots.id })

  return getFarmerHarvestLot(farmerId, inserted.id)
}

export async function updateFarmerHarvestLot(
  farmerId: string,
  lotId: string,
  body: SaveHarvestLotBodyDTO
): Promise<HarvestLotDTO> {
  const farmId = await resolveOptionalOwnedFarm(farmerId, body.farmId)
  const db = getDb()
  const now = new Date()

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(harvestLots)
      .where(and(eq(harvestLots.id, lotId), eq(harvestLots.farmerId, farmerId)))
      .for('update')
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Lot panen tidak ditemukan', 'NOT_FOUND')
    }

    const allocatedKg = Number(existing.allocatedKg)
    if (body.totalHarvestedKg + 0.0001 < allocatedKg) {
      throw new ApiError(
        409,
        `Total panen tidak boleh kurang dari stok yang sudah dialokasikan (${allocatedKg.toFixed(1)} kg)`,
        'TOTAL_BELOW_ALLOCATED'
      )
    }

    await tx
      .update(harvestLots)
      .set({
        farmId,
        commodityName: body.commodityName,
        category: body.category,
        condition: body.condition,
        harvestDate: new Date(body.harvestDate),
        totalHarvestedKg: body.totalHarvestedKg.toFixed(3),
        notes: body.notes ?? null,
        updatedAt: now,
      })
      .where(and(eq(harvestLots.id, lotId), eq(harvestLots.farmerId, farmerId)))

    await tx.insert(auditLogs).values({
      actorId: farmerId,
      action: 'harvest_lot.updated',
      targetType: 'harvest_lot',
      targetId: lotId,
      beforeState: {
        totalHarvestedKg: existing.totalHarvestedKg,
        allocatedKg: existing.allocatedKg,
      },
      afterState: {
        totalHarvestedKg: body.totalHarvestedKg.toFixed(3),
        allocatedKg: existing.allocatedKg,
      },
    })
  })

  return getFarmerHarvestLot(farmerId, lotId)
}

export async function deleteFarmerHarvestLot(farmerId: string, lotId: string): Promise<void> {
  const db = getDb()
  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(harvestLots)
      .where(and(eq(harvestLots.id, lotId), eq(harvestLots.farmerId, farmerId)))
      .for('update')
      .limit(1)

    if (!existing) {
      throw new ApiError(404, 'Lot panen tidak ditemukan', 'NOT_FOUND')
    }

    if (Number(existing.allocatedKg) > 0) {
      throw new ApiError(
        409,
        'Lot panen yang sudah dialokasikan ke penawaran tidak dapat dihapus',
        'LOT_ALLOCATED'
      )
    }

    const [linkedOffer] = await tx
      .select({ id: offers.id })
      .from(offers)
      .where(eq(offers.harvestLotId, lotId))
      .limit(1)

    if (linkedOffer) {
      throw new ApiError(409, 'Lot panen masih terhubung ke penawaran yang ada', 'LOT_IN_USE')
    }

    await tx
      .delete(harvestLots)
      .where(and(eq(harvestLots.id, lotId), eq(harvestLots.farmerId, farmerId)))
  })
}
