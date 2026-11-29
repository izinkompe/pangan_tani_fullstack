import { z } from 'zod'
import type { FarmerReview, FarmerReviewsSummary, FarmerReviewTopic } from '@/types/api/farmers'

const REVIEW_TOPICS: ReadonlyArray<FarmerReviewTopic> = [
  'freshness',
  'weight_accuracy',
  'pickup_ease',
  'condition_match',
]

export function buildFarmerReviewsSummary(reviews: FarmerReview[]): FarmerReviewsSummary {
  const totalRatings = reviews.length
  const totalRatingSum = reviews.reduce((acc, review) => acc + review.rating, 0)
  const averageRating = totalRatings > 0 ? Number((totalRatingSum / totalRatings).toFixed(1)) : 0
  const positiveCount = reviews.filter((review) => review.rating >= 4).length
  const satisfactionPercent =
    totalRatings > 0 ? Math.round((positiveCount / totalRatings) * 100) : 0

  const starCounts = new Map<number, number>()
  const topicCountsMap = new Map<FarmerReviewTopic, number>()

  for (const review of reviews) {
    starCounts.set(review.rating, (starCounts.get(review.rating) ?? 0) + 1)
    for (const topic of review.topics) {
      topicCountsMap.set(topic, (topicCountsMap.get(topic) ?? 0) + 1)
    }
  }

  return {
    averageRating,
    totalRatings,
    totalReviews: totalRatings,
    satisfactionPercent,
    breakdown: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: starCounts.get(stars) ?? 0,
    })),
    topicCounts: REVIEW_TOPICS.map((topic) => ({
      topic,
      count: topicCountsMap.get(topic) ?? 0,
    })),
  }
}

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
