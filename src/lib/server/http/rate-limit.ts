import 'server-only'
import { ApiError } from '@/lib/api/errors'
import { buildKvKey, getKvValue, setKvValue } from '@/lib/server/cache/kv-cache'

export interface RateLimitOptions {
  namespace: string
  identifier: string
  limit: number
  windowSeconds: number
}

interface RateLimitRecord {
  count: number
  resetAt: number
}

export async function enforceRateLimit(options: RateLimitOptions): Promise<void> {
  const key = buildKvKey('ratelimit', options.namespace, options.identifier)
  const now = Date.now()
  const current = await getKvValue<RateLimitRecord>(key)

  if (!current || current.resetAt <= now) {
    await setKvValue<RateLimitRecord>(
      key,
      { count: 1, resetAt: now + options.windowSeconds * 1000 },
      options.windowSeconds
    )
    return
  }

  if (current.count >= options.limit) {
    throw new ApiError(
      429,
      'Terlalu banyak permintaan. Silakan tunggu beberapa saat sebelum mencoba lagi.',
      'RATE_LIMITED'
    )
  }

  const remainingSeconds = Math.max(60, Math.ceil((current.resetAt - now) / 1000))
  await setKvValue<RateLimitRecord>(
    key,
    { count: current.count + 1, resetAt: current.resetAt },
    remainingSeconds
  )
}
