import { z } from 'zod'

export const NeedIdParamsSchema = z.object({
  id: z.uuid(),
})

export const NeedResponseParamsSchema = z.object({
  id: z.uuid(),
  responseId: z.uuid(),
})

export const CreateNeedBodySchema = z.object({
  commodityName: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  neededQuantityKg: z.number().positive(),
  maxPricePerKg: z.int().positive().nullable().optional(),
  targetArea: z.string().trim().min(2).max(120),
  targetDate: z.iso.date(),
  notes: z.string().trim().max(500).optional(),
})

export const UpdateNeedStatusBodySchema = z.object({
  status: z.enum(['open', 'fulfilled', 'closed']),
})

export const SaveNeedResponseBodySchema = z.object({
  offerId: z.uuid(),
  offeredQuantityKg: z.number().positive(),
  offeredPricePerKg: z.int().positive(),
  availableDate: z.iso.date().optional(),
  message: z.string().trim().max(500).optional(),
})

export type CreateNeedBodyDTO = z.output<typeof CreateNeedBodySchema>
export type UpdateNeedStatusBodyDTO = z.output<typeof UpdateNeedStatusBodySchema>
export type SaveNeedResponseBodyDTO = z.output<typeof SaveNeedResponseBodySchema>
