import { z } from 'zod'

import { CommodityConditionInputSchema } from '@/lib/server/offers/offers.dto'

export const HarvestLotIdParamsSchema = z.object({
  id: z.string().check(z.uuid({ error: 'ID lot panen harus berupa UUID yang valid' })),
})

export const SaveHarvestLotBodySchema = z.object({
  farmId: z
    .string()
    .check(z.uuid({ error: 'Pilih kebun asal panen' }))
    .optional(),
  commodityName: z.string().trim().min(3, { error: 'Nama komoditas minimal 3 karakter' }).max(120),
  category: z.string().trim().min(1).max(60),
  condition: CommodityConditionInputSchema,
  harvestDate: z.iso.datetime(),
  totalHarvestedKg: z.number().min(0.001).max(500_000).multipleOf(0.001),
  notes: z.string().trim().max(300).optional(),
})

export type SaveHarvestLotBodyDTO = z.output<typeof SaveHarvestLotBodySchema>

export interface HarvestLotDTO {
  id: string
  farmerId: string
  farmId?: string
  farmName?: string
  commodityName: string
  category: string
  condition: 'surplus' | 'grade_b' | 'imperfect_shape' | 'ripe_urgent'
  harvestDate: string
  totalHarvestedKg: number
  allocatedKg: number
  remainingKg: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface HarvestLotRow {
  id: string
  farmerId: string
  farmId: string | null
  farmName: string | null
  commodityName: string
  category: string
  condition: HarvestLotDTO['condition']
  harvestDate: Date
  totalHarvestedKg: string
  allocatedKg: string
  notes: string | null
  createdAt: Date
  updatedAt: Date
}

export function toHarvestLotDTO(row: HarvestLotRow): HarvestLotDTO {
  const totalHarvestedKg = Number(row.totalHarvestedKg)
  const allocatedKg = Number(row.allocatedKg)
  const remainingKg = Math.max(0, Number((totalHarvestedKg - allocatedKg).toFixed(3)))

  return {
    id: row.id,
    farmerId: row.farmerId,
    farmId: row.farmId ?? undefined,
    farmName: row.farmName ?? undefined,
    commodityName: row.commodityName,
    category: row.category,
    condition: row.condition,
    harvestDate: row.harvestDate.toISOString(),
    totalHarvestedKg,
    allocatedKg,
    remainingKg,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}
