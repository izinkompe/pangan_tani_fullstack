import { z } from 'zod'

export const OfferIdParamsSchema = z.object({
  id: z.string().uuid('ID penawaran harus berupa UUID yang valid'),
})

export const OfferListQuerySchema = z.object({
  category: z.string().trim().max(60).optional(),
  q: z.string().trim().max(120).optional(),
  farmerId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(24),
  offset: z.coerce.number().int().min(0).default(0),
})

export const SaveFarmerOfferBodySchema = z.object({
  farmId: z.string().uuid().nullable().optional(),
  commodityName: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  condition: z.enum(['fresh_surplus', 'ripe_urgent', 'grade_b', 'cosmetic_imperfect']),
  status: z.enum(['draft', 'active']).default('draft'),
  description: z.string().trim().min(5).max(2000),
  pricePerKg: z.number().int().positive(),
  minOrderKg: z.number().positive().default(1),
  availableStockKg: z.number().nonnegative(),
  harvestDate: z.string().datetime(),
  orderDeadline: z.string().datetime(),
  pickupAddressArea: z.string().trim().min(2).max(120),
  pickupFullAddress: z.string().trim().min(5).max(300),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  scheduleSlots: z
    .array(
      z.object({
        date: z.string().trim().min(8).max(20),
        startTime: z.string().trim().min(4).max(10),
        endTime: z.string().trim().min(4).max(10),
        isAvailable: z.boolean().default(true),
      })
    )
    .max(20)
    .default([]),
  photos: z
    .array(
      z.object({
        objectKey: z.string().trim().min(1).max(300),
        url: z.string().url(),
      })
    )
    .max(5)
    .default([]),
})

export const AdjustOfferStockBodySchema = z.object({
  deltaKg: z.number().refine((v) => v !== 0, 'Perubahan stok tidak boleh 0'),
  reason: z.string().trim().min(3).max(300),
})

export type OfferListQueryDTO = z.infer<typeof OfferListQuerySchema>
export type SaveFarmerOfferBodyDTO = z.infer<typeof SaveFarmerOfferBodySchema>
export type AdjustOfferStockBodyDTO = z.infer<typeof AdjustOfferStockBodySchema>

export interface OfferScheduleSlotDTO {
  id: string
  date: string
  startTime: string
  endTime: string
  isAvailable: boolean
}

export interface PublicOfferDTO {
  id: string
  farmerId: string
  farmerName: string
  commodityName: string
  category: string
  condition: 'fresh_surplus' | 'ripe_urgent' | 'grade_b' | 'cosmetic_imperfect'
  status: 'draft' | 'active' | 'closed' | 'expired'
  description: string
  pricePerKg: number
  minOrderKg: number
  availableStockKg: number
  harvestDate: string
  orderDeadline: string
  pickupAddressArea: string
  pickupFullAddress: string
  latitude: number
  longitude: number
  photos: string[]
  pickupScheduleSlots: OfferScheduleSlotDTO[]
}

export interface OwnerOfferDTO extends PublicOfferDTO {
  farmId: string | null
  reservedStockKg: number
  soldStockKg: number
}
