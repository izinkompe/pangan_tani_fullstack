import { z } from 'zod'

export const BookmarkListIdParamsSchema = z.object({
  listId: z.uuid(),
})

export const BookmarkListOfferParamsSchema = z.object({
  listId: z.uuid(),
  offerId: z.uuid(),
})

export const OfferIdParamSchema = z.object({
  offerId: z.uuid(),
})

export const ReviewIdParamSchema = z.object({
  reviewId: z.uuid(),
})

export const CreateBookmarkListBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
})

export const ReplyFarmerReviewBodySchema = z.object({
  reply: z.string().trim().min(2).max(1000),
})

export type CreateBookmarkListBodyDTO = z.output<typeof CreateBookmarkListBodySchema>
export type ReplyFarmerReviewBodyDTO = z.output<typeof ReplyFarmerReviewBodySchema>
