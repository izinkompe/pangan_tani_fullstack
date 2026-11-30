import 'server-only'
import { cache } from 'react'
import { buildKvKey, getOrSetKvCache } from '@/lib/server/cache/kv-cache'
import type { OfferListQueryDTO, PublicOfferDTO } from './offers.dto'
import { findExpiringOffers, findPublicOfferById, findPublicOffers } from './offers.repository'

export const getCachedPublicOffers = cache(
  async (query: OfferListQueryDTO): Promise<PublicOfferDTO[]> => {
    const isDefault = !query.category && !query.q && !query.farmerId && query.offset === 0
    if (!isDefault) {
      return findPublicOffers(query)
    }
    const key = buildKvKey('offers', 'list', 'default')
    return getOrSetKvCache(key, 60, () => findPublicOffers(query))
  }
)

export const getCachedExpiringOffers = cache(async (): Promise<PublicOfferDTO[]> => {
  const key = buildKvKey('offers', 'expiring-soon')
  return getOrSetKvCache(key, 60, () => findExpiringOffers(12))
})

export const getCachedPublicOfferById = cache(
  async (id: string): Promise<PublicOfferDTO | null> => {
    const key = buildKvKey('offers', 'detail', id)
    return getOrSetKvCache(key, 60, () => findPublicOfferById(id))
  }
)
