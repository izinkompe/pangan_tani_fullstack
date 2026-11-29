import 'server-only'
import { cache } from 'react'
import { buildKvKey, getOrSetKvCache } from '@/lib/server/cache/kv-cache'
import type { PublicFarmerStoreDTO } from './farmers.dto'
import { findPublicFarmerStore } from './farmers.repository'

export const getCachedPublicFarmerStore = cache(
  async (farmerId: string): Promise<PublicFarmerStoreDTO | null> => {
    const key = buildKvKey('farmers', 'store-v2', farmerId)
    return getOrSetKvCache(key, 60, () => findPublicFarmerStore(farmerId))
  }
)
