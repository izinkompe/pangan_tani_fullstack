import { describe, expect, test } from 'bun:test'
import { FarmerReviewsResponseSchema } from '@/types/api/farmers'
import { buildFarmerReviewsSummary } from './interactions.dto'

describe('buildFarmerReviewsSummary', () => {
  test('returns valid zeroed summary when reviews are empty', () => {
    const summary = buildFarmerReviewsSummary([])
    const parsed = FarmerReviewsResponseSchema.parse({ summary, reviews: [] })

    expect(parsed.summary.averageRating).toBe(0)
    expect(parsed.summary.totalRatings).toBe(0)
    expect(parsed.summary.satisfactionPercent).toBe(0)
    expect(parsed.summary.breakdown).toHaveLength(5)
    expect(parsed.summary.topicCounts).toHaveLength(4)
  })

  test('aggregates ratings, breakdown, and satisfactionPercent accurately', () => {
    const reviews = [
      {
        id: 'rev-1',
        farmerId: 'farmer-1',
        orderId: 'ord-1',
        offerId: 'off-1',
        commodityName: 'Tomat Ceri',
        quantityKg: 5,
        buyerDisplayName: 'Ibu Sari',
        rating: 5,
        topics: ['freshness'],
        comment: 'Segar sekali',
        photos: [],
        helpfulCount: 2,
        createdAt: '2026-11-28T10:00:00.000Z',
      },
      {
        id: 'rev-2',
        farmerId: 'farmer-1',
        orderId: 'ord-2',
        offerId: 'off-1',
        commodityName: 'Tomat Ceri',
        quantityKg: 3,
        buyerDisplayName: 'Pak Budi',
        rating: 3,
        topics: [],
        comment: 'Cukup baik',
        photos: [],
        helpfulCount: 0,
        createdAt: '2026-11-28T09:00:00.000Z',
      },
    ]

    const summary = buildFarmerReviewsSummary(reviews)
    const parsed = FarmerReviewsResponseSchema.parse({ summary, reviews })

    expect(parsed.summary.averageRating).toBe(4)
    expect(parsed.summary.totalRatings).toBe(2)
    expect(parsed.summary.satisfactionPercent).toBe(50)
    expect(parsed.summary.breakdown.find((item) => item.stars === 5)?.count).toBe(1)
    expect(parsed.summary.breakdown.find((item) => item.stars === 3)?.count).toBe(1)
    expect(parsed.summary.topicCounts.find((item) => item.topic === 'freshness')?.count).toBe(1)
  })
})
