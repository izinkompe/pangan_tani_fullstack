import { z } from 'zod'

export const OfferIdParamsSchema = z.object({
  id: z.string().check(z.uuid({ error: 'ID penawaran harus berupa UUID yang valid' })),
})

export const OfferListQuerySchema = z.object({
  category: z.string().trim().max(60).optional(),
  q: z.string().trim().max(120).optional(),
  farmerId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  offset: z.coerce.number().int().min(0).default(0),
})

export const CommodityConditionInputSchema = z.enum([
  'surplus',
  'grade_b',
  'imperfect_shape',
  'ripe_urgent',
])

export const DynamicPriceRuleInputSchema = z.object({
  startPrice: z.int().positive(),
  minPrice: z.int().positive(),
  dropIntervalHours: z.number().positive(),
  dropAmount: z.int().positive(),
})

export const SaveFarmerOfferBodySchema = z
  .object({
    farmId: z.string().check(z.uuid({ error: 'Pilih kebun asal panen' })),
    harvestLotId: z
      .string()
      .check(z.uuid({ error: 'ID lot panen tidak valid' }))
      .optional(),
    commodityName: z
      .string()
      .trim()
      .min(3, { error: 'Nama komoditas minimal 3 karakter' })
      .max(120),
    category: z.string().trim().min(1).max(60),
    condition: CommodityConditionInputSchema,
    conditionNote: z.string().trim().max(240).optional(),
    surplusReason: z.string().trim().max(280).optional(),
    estimatedPortionNote: z.string().trim().max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    harvestDate: z.iso.datetime(),
    availableStockKg: z.number().min(0.001).max(100_000).multipleOf(0.001),
    minOrderKg: z.number().positive().default(0.001),
    pricePerKg: z.int().positive(),
    dynamicPriceRule: DynamicPriceRuleInputSchema.optional(),
    orderDeadline: z.iso.datetime(),
    pickupScheduleSlots: z
      .array(
        z.object({
          id: z.string().optional(),
          date: z.string().trim().min(8).max(20),
          startTime: z.string().trim().min(4).max(10),
          endTime: z.string().trim().min(4).max(10),
          isAvailable: z.boolean().default(true),
        })
      )
      .min(1, { error: 'Tambahkan minimal satu slot jadwal pengambilan' })
      .max(20),
    photos: z.array(z.string().trim().min(1).max(500)).max(5).default([]),
    status: z.enum(['draft', 'active']).default('draft'),
  })
  .refine(
    (data) =>
      !data.dynamicPriceRule || data.dynamicPriceRule.minPrice <= data.dynamicPriceRule.startPrice,
    {
      error: 'Harga minimum tidak boleh melebihi harga awal',
      path: ['dynamicPriceRule', 'minPrice'],
    }
  )

export const AdjustOfferStockBodySchema = z.object({
  availableStockKg: z.number().min(0).max(100_000).multipleOf(0.001),
  unfitDeltaKg: z.number().min(0).max(100_000).multipleOf(0.001).default(0),
  condition: CommodityConditionInputSchema,
  conditionNote: z.string().trim().max(240).optional(),
  closeOffer: z.boolean().optional(),
})

export type OfferListQueryDTO = z.output<typeof OfferListQuerySchema>
export type SaveFarmerOfferBodyDTO = z.output<typeof SaveFarmerOfferBodySchema>
export type AdjustOfferStockBodyDTO = z.output<typeof AdjustOfferStockBodySchema>

export interface OfferScheduleSlotDTO {
  id: string
  date: string
  startTime: string
  endTime: string
  isAvailable: boolean
}

export interface DynamicPriceRuleDTO {
  startPrice: number
  minPrice: number
  dropIntervalHours: number
  dropAmount: number
}

export interface PublicOfferDTO {
  id: string
  farmerId: string
  farmerName: string
  commodityName: string
  category: string
  condition: 'surplus' | 'grade_b' | 'imperfect_shape' | 'ripe_urgent'
  conditionNote?: string
  surplusReason?: string
  estimatedPortionNote?: string
  status: 'draft' | 'active' | 'closed' | 'expired'
  description: string
  pricePerKg: number
  minOrderKg: number
  availableStockKg: number
  reservedStockKg: number
  soldStockKg: number
  unfitStockKg: number
  dynamicPriceRule?: DynamicPriceRuleDTO
  dynamicPriceStartsAt?: string
  harvestDate: string
  orderDeadline: string
  pickupAddressArea: string
  photos: string[]
  pickupScheduleSlots: OfferScheduleSlotDTO[]
  createdAt: string
  updatedAt: string
}

export interface OwnerOfferDTO extends PublicOfferDTO {
  farmId?: string
  harvestLotId?: string
  pickupAddressFull: string
  latitude: number
  longitude: number
}
