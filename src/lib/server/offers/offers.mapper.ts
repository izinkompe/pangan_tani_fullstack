import type { DynamicPriceRuleRecord } from '@/lib/db/schema'
import type { OfferScheduleSlotDTO, OwnerOfferDTO, PublicOfferDTO } from './offers.dto'

export interface OfferRow {
  id: string
  farmerId: string
  farmerName: string
  farmId: string | null
  harvestLotId: string | null
  commodityName: string
  category: string
  condition: PublicOfferDTO['condition']
  conditionNote: string | null
  surplusReason: string | null
  estimatedPortionNote: string | null
  status: PublicOfferDTO['status']
  description: string
  pricePerKg: number
  minOrderKg: string
  availableStockKg: string
  reservedStockKg: string
  soldStockKg: string
  unfitStockKg: string
  dynamicPriceRule: DynamicPriceRuleRecord | null
  dynamicPriceStartsAt: Date | null
  harvestDate: Date
  orderDeadline: Date
  pickupAddressArea: string
  pickupFullAddress: string
  latitude: number
  longitude: number
  createdAt: Date
  updatedAt: Date
}

export function toPublicOfferDTO(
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
    conditionNote: row.conditionNote ?? undefined,
    surplusReason: row.surplusReason ?? undefined,
    estimatedPortionNote: row.estimatedPortionNote ?? undefined,
    status: row.status,
    description: row.description,
    pricePerKg: row.pricePerKg,
    minOrderKg: Number(row.minOrderKg),
    availableStockKg: Number(row.availableStockKg),
    reservedStockKg: Number(row.reservedStockKg),
    soldStockKg: Number(row.soldStockKg),
    unfitStockKg: Number(row.unfitStockKg),
    dynamicPriceRule: row.dynamicPriceRule ?? undefined,
    dynamicPriceStartsAt: row.dynamicPriceStartsAt
      ? row.dynamicPriceStartsAt.toISOString()
      : undefined,
    harvestDate: row.harvestDate.toISOString(),
    orderDeadline: row.orderDeadline.toISOString(),
    pickupAddressArea: row.pickupAddressArea,
    photos: photosByOffer.get(row.id) ?? [],
    pickupScheduleSlots: slotsByOffer.get(row.id) ?? [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function toOwnerOfferDTO(
  row: OfferRow,
  slotsByOffer: Map<string, OfferScheduleSlotDTO[]>,
  photosByOffer: Map<string, string[]>
): OwnerOfferDTO {
  return {
    ...toPublicOfferDTO(row, slotsByOffer, photosByOffer),
    farmId: row.farmId ?? undefined,
    harvestLotId: row.harvestLotId ?? undefined,
    pickupAddressFull: row.pickupFullAddress,
    latitude: row.latitude,
    longitude: row.longitude,
  }
}
