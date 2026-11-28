import { z } from 'zod'

export const NeedIdParamsSchema = z.object({
  id: z.string().uuid(),
})

export const NeedResponseParamsSchema = z.object({
  id: z.string().uuid(),
  responseId: z.string().uuid(),
})

export const CreateNeedBodySchema = z.object({
  commodityName: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  quantityKg: z.number().positive(),
  maxPricePerKg: z.number().int().positive().nullable().optional(),
  areaName: z.string().trim().min(2).max(120),
  neededBy: z.string().datetime(),
  notes: z.string().trim().max(500).optional(),
})

export const UpdateNeedStatusBodySchema = z.object({
  status: z.enum(['open', 'fulfilled', 'closed']),
})

export const SaveNeedResponseBodySchema = z.object({
  offerId: z.string().uuid(),
  offeredQuantityKg: z.number().positive(),
  pricePerKg: z.number().int().positive(),
  message: z.string().trim().max(500).optional(),
})

export type CreateNeedBodyDTO = z.infer<typeof CreateNeedBodySchema>
export type UpdateNeedStatusBodyDTO = z.infer<typeof UpdateNeedStatusBodySchema>
export type SaveNeedResponseBodyDTO = z.infer<typeof SaveNeedResponseBodySchema>
