import { z } from 'zod'
import { CommodityConditionSchema } from './offers'

export const HarvestLotSchema = z.object({
  id: z.string(),
  farmerId: z.string(),
  farmId: z.string().optional(),
  farmName: z.string().optional(),
  commodityName: z.string(),
  category: z.string(),
  condition: CommodityConditionSchema,
  harvestDate: z.string(),
  totalHarvestedKg: z.number().positive(),
  allocatedKg: z.number().nonnegative(),
  remainingKg: z.number().nonnegative(),
  notes: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
})
export type HarvestLot = z.infer<typeof HarvestLotSchema>

export const SaveHarvestLotRequestSchema = z.object({
  farmId: z.string().trim().min(1, 'Pilih kebun asal panen').optional(),
  commodityName: z.string().trim().min(3, 'Nama komoditas minimal 3 karakter').max(120),
  category: z.string().trim().min(1, 'Pilih kategori komoditas'),
  condition: CommodityConditionSchema,
  harvestDate: z.string().trim().min(1, 'Isi tanggal panen'),
  totalHarvestedKg: z
    .number()
    .min(0.001, 'Total panen minimal 0,001 kg')
    .max(500_000, 'Total panen maksimal 500.000 kg')
    .multipleOf(0.001, 'Ketelitian berat maksimal 3 angka di belakang koma'),
  notes: z.string().trim().max(300, 'Catatan maksimal 300 karakter').optional(),
})
export type SaveHarvestLotRequest = z.infer<typeof SaveHarvestLotRequestSchema>
