import 'server-only'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { ApiError } from '@/lib/api/errors'
import { getDb } from '@/lib/db'
import {
  bookmarkListItems,
  bookmarkLists,
  farmerFollows,
  farmerReviews,
  farmerStores,
  offerPhotos,
  offers,
  orders,
  reviewHelpfulVotes,
  userFavoriteOffers,
  userProfiles,
} from '@/lib/db/schema'
import type { FarmerReview } from '@/types/api/farmers'
import type { PublicOfferDTO } from '@/lib/server/offers/offers.dto'
import { findPublicOffersByIds } from '@/lib/server/offers/offers.repository'

export async function getUserFavorites(userId: string) {
  const db = getDb()
  const [favRows, followRows] = await Promise.all([
    db
      .select({ offerId: userFavoriteOffers.offerId })
      .from(userFavoriteOffers)
      .where(eq(userFavoriteOffers.userId, userId))
      .orderBy(desc(userFavoriteOffers.createdAt)),
    db
      .select({ farmerId: farmerFollows.farmerId })
      .from(farmerFollows)
      .where(eq(farmerFollows.userId, userId))
      .orderBy(desc(farmerFollows.createdAt)),
  ])

  const favoriteOfferIds = favRows.map((row) => row.offerId)
  const followedFarmerIds = followRows.map((row) => row.farmerId)
  const offersList = await findPublicOffersByIds(favoriteOfferIds)

  if (followedFarmerIds.length === 0) {
    return { offers: offersList, farmers: [] }
  }

  const [storeRows, activeOfferCountRows, followerCountRows, reviewStatRows] = await Promise.all([
    db
      .select({
        farmerId: farmerStores.farmerId,
        storeName: farmerStores.storeName,
        bio: farmerStores.bio,
        logoUrl: farmerStores.logoUrl,
        coverUrl: farmerStores.coverUrl,
        areaName: farmerStores.areaName,
        pickupInstructions: farmerStores.pickupInstructions,
        farmerName: userProfiles.name,
        isVerifiedFarmer: userProfiles.isVerifiedFarmer,
        joinedAt: userProfiles.createdAt,
      })
      .from(farmerStores)
      .innerJoin(userProfiles, eq(farmerStores.farmerId, userProfiles.userId))
      .where(inArray(farmerStores.farmerId, followedFarmerIds)),
    db
      .select({
        farmerId: offers.farmerId,
        count: sql<number>`count(*)::int`,
      })
      .from(offers)
      .where(and(inArray(offers.farmerId, followedFarmerIds), eq(offers.status, 'active')))
      .groupBy(offers.farmerId),
    db
      .select({
        farmerId: farmerFollows.farmerId,
        count: sql<number>`count(*)::int`,
      })
      .from(farmerFollows)
      .where(inArray(farmerFollows.farmerId, followedFarmerIds))
      .groupBy(farmerFollows.farmerId),
    db
      .select({
        farmerId: farmerReviews.farmerId,
        totalRatings: sql<number>`count(*)::int`,
        avgRating: sql<number>`coalesce(avg(${farmerReviews.rating}), 0)::float`,
        positiveCount: sql<number>`count(*) filter (where ${farmerReviews.rating} >= 4)::int`,
      })
      .from(farmerReviews)
      .where(inArray(farmerReviews.farmerId, followedFarmerIds))
      .groupBy(farmerReviews.farmerId),
  ])

  const storeById = new Map(storeRows.map((row) => [row.farmerId, row]))
  const activeOfferCountById = new Map(activeOfferCountRows.map((row) => [row.farmerId, row.count]))
  const followerCountById = new Map(followerCountRows.map((row) => [row.farmerId, row.count]))
  const reviewStatById = new Map(reviewStatRows.map((row) => [row.farmerId, row]))

  const farmers = followedFarmerIds.flatMap((farmerId) => {
    const store = storeById.get(farmerId)
    if (!store) return []
    const reviewStat = reviewStatById.get(farmerId)
    const totalRatings = reviewStat?.totalRatings ?? 0
    const positiveCount = reviewStat?.positiveCount ?? 0
    const satisfactionPercent =
      totalRatings > 0 ? Math.round((positiveCount / totalRatings) * 100) : 0

    return [
      {
        id: store.farmerId,
        farmName: store.storeName,
        farmerDisplayName: store.farmerName,
        farmerType: 'individual' as const,
        isVerifiedFarmer: store.isVerifiedFarmer,
        areaName: store.areaName,
        avatarUrl: store.logoUrl ?? undefined,
        coverImageUrl: store.coverUrl ?? undefined,
        description: store.bio ?? '',
        publicPickupNotes: store.pickupInstructions ?? '',
        primaryCommodities: [] as const,
        joinedAt: store.joinedAt.toISOString(),
        stats: {
          averageRating: reviewStat?.avgRating ?? 0,
          totalRatings,
          totalReviews: totalRatings,
          satisfactionPercent,
          totalDistributedKg: 0,
          followerCount: followerCountById.get(farmerId) ?? 0,
          activeOffersCount: activeOfferCountById.get(farmerId) ?? 0,
        },
        isFollowing: true,
      },
    ]
  })

  return { offers: offersList, farmers }
}

export async function toggleFavoriteOffer(userId: string, offerId: string) {
  const db = getDb()
  const existing = await db
    .select({ offerId: userFavoriteOffers.offerId })
    .from(userFavoriteOffers)
    .where(and(eq(userFavoriteOffers.userId, userId), eq(userFavoriteOffers.offerId, offerId)))
    .limit(1)

  if (existing[0]) {
    await db
      .delete(userFavoriteOffers)
      .where(and(eq(userFavoriteOffers.userId, userId), eq(userFavoriteOffers.offerId, offerId)))
  } else {
    await db.insert(userFavoriteOffers).values({ userId, offerId }).onConflictDoNothing()
  }

  const all = await db
    .select({ offerId: userFavoriteOffers.offerId })
    .from(userFavoriteOffers)
    .where(eq(userFavoriteOffers.userId, userId))

  return { favoriteOfferIds: all.map((row) => row.offerId) }
}

export async function listUserBookmarkLists(userId: string) {
  const db = getDb()
  const lists = await db
    .select({ id: bookmarkLists.id, name: bookmarkLists.name, createdAt: bookmarkLists.createdAt })
    .from(bookmarkLists)
    .where(eq(bookmarkLists.userId, userId))
    .orderBy(desc(bookmarkLists.createdAt))

  if (lists.length === 0) return { lists: [] }

  const items = await db
    .select({ listId: bookmarkListItems.listId, offerId: bookmarkListItems.offerId })
    .from(bookmarkListItems)
    .where(
      inArray(
        bookmarkListItems.listId,
        lists.map((l) => l.id)
      )
    )

  const byList = new Map<string, string[]>()
  for (const item of items) {
    const arr = byList.get(item.listId) ?? []
    arr.push(item.offerId)
    byList.set(item.listId, arr)
  }

  const uniqueOfferIds = Array.from(new Set(items.map((item) => item.offerId)))
  const hydratedOffers = await findPublicOffersByIds(uniqueOfferIds)
  const offersById = new Map<string, PublicOfferDTO>(
    hydratedOffers.map((offer) => [offer.id, offer])
  )

  return {
    lists: lists.map((list) => {
      const offerIds = byList.get(list.id) ?? []
      return {
        id: list.id,
        name: list.name,
        offerIds,
        offers: offerIds.flatMap((id) => {
          const offer = offersById.get(id)
          return offer ? [offer] : []
        }),
        createdAt: list.createdAt.toISOString(),
      }
    }),
  }
}

export async function createUserBookmarkList(userId: string, name: string) {
  const db = getDb()
  const [created] = await db.insert(bookmarkLists).values({ userId, name }).returning({
    id: bookmarkLists.id,
    name: bookmarkLists.name,
    createdAt: bookmarkLists.createdAt,
  })

  return {
    id: created.id,
    name: created.name,
    offerIds: [] as string[],
    offers: [] as PublicOfferDTO[],
    createdAt: created.createdAt.toISOString(),
  }
}

export async function deleteUserBookmarkList(userId: string, listId: string) {
  const db = getDb()
  const deleted = await db
    .delete(bookmarkLists)
    .where(and(eq(bookmarkLists.id, listId), eq(bookmarkLists.userId, userId)))
    .returning({ id: bookmarkLists.id })

  if (!deleted[0]) {
    throw new ApiError(404, 'Daftar bookmark tidak ditemukan', 'NOT_FOUND')
  }
  return { deletedId: deleted[0].id }
}

export async function toggleBookmarkListOffer(userId: string, listId: string, offerId: string) {
  const db = getDb()
  const owned = await db
    .select({ id: bookmarkLists.id })
    .from(bookmarkLists)
    .where(and(eq(bookmarkLists.id, listId), eq(bookmarkLists.userId, userId)))
    .limit(1)

  if (!owned[0]) {
    throw new ApiError(404, 'Daftar bookmark tidak ditemukan', 'NOT_FOUND')
  }

  const existing = await db
    .select({ offerId: bookmarkListItems.offerId })
    .from(bookmarkListItems)
    .where(and(eq(bookmarkListItems.listId, listId), eq(bookmarkListItems.offerId, offerId)))
    .limit(1)

  if (existing[0]) {
    await db
      .delete(bookmarkListItems)
      .where(and(eq(bookmarkListItems.listId, listId), eq(bookmarkListItems.offerId, offerId)))
  } else {
    await db.insert(bookmarkListItems).values({ listId, offerId }).onConflictDoNothing()
  }

  const rows = await db
    .select({ offerId: bookmarkListItems.offerId })
    .from(bookmarkListItems)
    .where(eq(bookmarkListItems.listId, listId))

  return { listId, offerIds: rows.map((r) => r.offerId) }
}

export async function toggleFollowFarmer(userId: string, farmerId: string) {
  const db = getDb()
  const existing = await db
    .select({ farmerId: farmerFollows.farmerId })
    .from(farmerFollows)
    .where(and(eq(farmerFollows.userId, userId), eq(farmerFollows.farmerId, farmerId)))
    .limit(1)

  const isFollowing = !existing[0]
  if (existing[0]) {
    await db
      .delete(farmerFollows)
      .where(and(eq(farmerFollows.userId, userId), eq(farmerFollows.farmerId, farmerId)))
  } else {
    await db.insert(farmerFollows).values({ userId, farmerId }).onConflictDoNothing()
  }

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(farmerFollows)
    .where(eq(farmerFollows.farmerId, farmerId))

  return { farmerId, isFollowing, followerCount: countRow?.count ?? 0 }
}

export async function listFarmerReviews(
  farmerId: string,
  viewerUserId?: string
): Promise<FarmerReview[]> {
  const db = getDb()
  const rows = await db
    .select({
      id: farmerReviews.id,
      orderId: farmerReviews.orderId,
      farmerId: farmerReviews.farmerId,
      offerId: orders.offerId,
      commodityName: orders.commodityNameSnapshot,
      quantityKg: orders.quantityKg,
      buyerName: userProfiles.name,
      rating: farmerReviews.rating,
      comment: farmerReviews.comment,
      farmerReply: farmerReviews.farmerReply,
      farmerRepliedAt: farmerReviews.farmerRepliedAt,
      createdAt: farmerReviews.createdAt,
    })
    .from(farmerReviews)
    .innerJoin(orders, eq(farmerReviews.orderId, orders.id))
    .innerJoin(userProfiles, eq(farmerReviews.buyerId, userProfiles.userId))
    .where(eq(farmerReviews.farmerId, farmerId))
    .orderBy(desc(farmerReviews.createdAt))

  if (rows.length === 0) {
    return []
  }

  const offerIds = Array.from(new Set(rows.map((row) => row.offerId)))
  const reviewIds = rows.map((row) => row.id)

  const [photoRows, helpfulCountRows, viewerVoteRows] = await Promise.all([
    db
      .select({
        offerId: offerPhotos.offerId,
        url: offerPhotos.url,
        sortOrder: offerPhotos.sortOrder,
      })
      .from(offerPhotos)
      .where(inArray(offerPhotos.offerId, offerIds))
      .orderBy(offerPhotos.sortOrder),
    db
      .select({
        reviewId: reviewHelpfulVotes.reviewId,
        count: sql<number>`count(*)::int`,
      })
      .from(reviewHelpfulVotes)
      .where(inArray(reviewHelpfulVotes.reviewId, reviewIds))
      .groupBy(reviewHelpfulVotes.reviewId),
    viewerUserId
      ? db
          .select({ reviewId: reviewHelpfulVotes.reviewId })
          .from(reviewHelpfulVotes)
          .where(
            and(
              eq(reviewHelpfulVotes.userId, viewerUserId),
              inArray(reviewHelpfulVotes.reviewId, reviewIds)
            )
          )
      : Promise.resolve([]),
  ])

  const firstPhotoByOfferId = new Map<string, string>()
  for (const photo of photoRows) {
    if (!firstPhotoByOfferId.has(photo.offerId)) {
      firstPhotoByOfferId.set(photo.offerId, photo.url)
    }
  }

  const helpfulCountByReviewId = new Map(helpfulCountRows.map((row) => [row.reviewId, row.count]))
  const viewerVotedSet = new Set(viewerVoteRows.map((row) => row.reviewId))

  return rows.map((row) => {
    const parsedQuantity = Number(row.quantityKg)
    const quantityKg = Number.isFinite(parsedQuantity) && parsedQuantity > 0 ? parsedQuantity : 1

    return {
      id: row.id,
      farmerId: row.farmerId,
      orderId: row.orderId,
      offerId: row.offerId,
      commodityName: row.commodityName,
      commodityPhotoUrl: firstPhotoByOfferId.get(row.offerId),
      quantityKg,
      buyerDisplayName: row.buyerName,
      rating: row.rating,
      topics: [],
      comment: row.comment,
      photos: [],
      helpfulCount: helpfulCountByReviewId.get(row.id) ?? 0,
      isHelpfulByMe: viewerUserId ? viewerVotedSet.has(row.id) : undefined,
      farmerReply:
        row.farmerReply && row.farmerRepliedAt
          ? {
              message: row.farmerReply,
              repliedAt: row.farmerRepliedAt.toISOString(),
            }
          : undefined,
      createdAt: row.createdAt.toISOString(),
    }
  })
}

export async function toggleReviewHelpful(userId: string, reviewId: string) {
  const db = getDb()
  const existing = await db
    .select({ reviewId: reviewHelpfulVotes.reviewId })
    .from(reviewHelpfulVotes)
    .where(and(eq(reviewHelpfulVotes.reviewId, reviewId), eq(reviewHelpfulVotes.userId, userId)))
    .limit(1)

  const isHelpfulByMe = !existing[0]
  if (existing[0]) {
    await db
      .delete(reviewHelpfulVotes)
      .where(and(eq(reviewHelpfulVotes.reviewId, reviewId), eq(reviewHelpfulVotes.userId, userId)))
  } else {
    await db.insert(reviewHelpfulVotes).values({ reviewId, userId }).onConflictDoNothing()
  }

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reviewHelpfulVotes)
    .where(eq(reviewHelpfulVotes.reviewId, reviewId))

  return { reviewId, isHelpfulByMe, helpfulCount: countRow?.count ?? 0 }
}

export async function replyToFarmerReview(farmerId: string, reviewId: string, reply: string) {
  const db = getDb()
  const [updated] = await db
    .update(farmerReviews)
    .set({ farmerReply: reply, farmerRepliedAt: new Date() })
    .where(and(eq(farmerReviews.id, reviewId), eq(farmerReviews.farmerId, farmerId)))
    .returning({ id: farmerReviews.id, farmerReply: farmerReviews.farmerReply })

  if (!updated) {
    throw new ApiError(404, 'Ulasan tidak ditemukan', 'NOT_FOUND')
  }
  return updated
}
