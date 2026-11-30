import 'server-only'
import Cloudflare from 'cloudflare'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

const KV_PREFIX = 'pt:v1'
const MEMORY_CACHE_MAX_ENTRIES = 500
const DEFAULT_L1_READ_TTL_MS = 30_000

interface MemoryCacheEntry {
  value: unknown
  expiresAt: number
}

const memoryCache = new Map<string, MemoryCacheEntry>()
const inFlightLoads = new Map<string, Promise<unknown>>()

let cachedClient: Cloudflare | null = null

function isRealValue(value: string | undefined): boolean {
  if (!value) return false
  return !value.startsWith('your-') && !value.startsWith('replace-')
}

function isKvConfigured(): boolean {
  return (
    isRealValue(env.CLOUDFLARE_ACCOUNT_ID) &&
    isRealValue(env.CLOUDFLARE_API_TOKEN) &&
    isRealValue(env.CLOUDFLARE_KV_NAMESPACE_ID)
  )
}

function getClient(): Cloudflare | null {
  if (!isKvConfigured()) return null
  if (!cachedClient) {
    cachedClient = new Cloudflare({
      apiToken: env.CLOUDFLARE_API_TOKEN,
      timeout: 2500,
      maxRetries: 0,
    })
  }
  return cachedClient
}

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    (error as { status?: unknown }).status === 404
  )
}

function getMemoryValue<T>(key: string): T | null {
  const entry = memoryCache.get(key)
  if (!entry) return null
  if (entry.expiresAt <= Date.now()) {
    memoryCache.delete(key)
    return null
  }
  return entry.value as T
}

function setMemoryValue(key: string, value: unknown, ttlMs: number): void {
  if (ttlMs <= 0) return
  if (!memoryCache.has(key) && memoryCache.size >= MEMORY_CACHE_MAX_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value
    if (oldestKey !== undefined) {
      memoryCache.delete(oldestKey)
    }
  }
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  })
}

export function buildKvKey(...segments: string[]): string {
  const clean = segments.map((segment) => segment.replace(/[^a-zA-Z0-9:_-]/g, '_'))
  return [KV_PREFIX, ...clean].join(':')
}

export async function getKvValue<T>(key: string): Promise<T | null> {
  const local = getMemoryValue<T>(key)
  if (local !== null) {
    return local
  }

  const client = getClient()
  if (!client || !env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_KV_NAMESPACE_ID) {
    return null
  }

  try {
    const response = await client.kv.namespaces.values.get(key, {
      account_id: env.CLOUDFLARE_ACCOUNT_ID,
      namespace_id: env.CLOUDFLARE_KV_NAMESPACE_ID,
    })
    const text = await response.text()
    if (!text) return null
    const parsed = JSON.parse(text) as T
    setMemoryValue(key, parsed, DEFAULT_L1_READ_TTL_MS)
    return parsed
  } catch (error) {
    if (!isNotFoundError(error)) {
      logger.warn(
        { key, err: error instanceof Error ? error.message : 'kv_read_error' },
        'KV read failed'
      )
    }
    return null
  }
}

export async function setKvValue<T>(key: string, value: T, ttlSeconds = 60): Promise<boolean> {
  const safeTtlSeconds = Math.max(1, Math.floor(ttlSeconds))
  setMemoryValue(key, value, safeTtlSeconds * 1000)

  const client = getClient()
  if (!client || !env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_KV_NAMESPACE_ID) {
    return false
  }

  try {
    await client.kv.namespaces.values.update(key, {
      account_id: env.CLOUDFLARE_ACCOUNT_ID,
      namespace_id: env.CLOUDFLARE_KV_NAMESPACE_ID,
      value: JSON.stringify(value),
      expiration_ttl: Math.max(60, safeTtlSeconds),
    })
    return true
  } catch (error) {
    logger.warn(
      { key, err: error instanceof Error ? error.message : 'kv_write_error' },
      'KV write failed'
    )
    return false
  }
}

export async function deleteKvKey(key: string): Promise<boolean> {
  memoryCache.delete(key)

  const client = getClient()
  if (!client || !env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_KV_NAMESPACE_ID) {
    return false
  }

  try {
    await client.kv.namespaces.values.delete(key, {
      account_id: env.CLOUDFLARE_ACCOUNT_ID,
      namespace_id: env.CLOUDFLARE_KV_NAMESPACE_ID,
    })
    return true
  } catch (error) {
    if (!isNotFoundError(error)) {
      logger.warn(
        { key, err: error instanceof Error ? error.message : 'kv_delete_error' },
        'KV delete failed'
      )
    }
    return false
  }
}

export async function getOrSetKvCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<T> {
  const local = getMemoryValue<T>(key)
  if (local !== null) {
    return local
  }

  const existingLoad = inFlightLoads.get(key)
  if (existingLoad) {
    return existingLoad as Promise<T>
  }

  const loadPromise = (async () => {
    const cached = await getKvValue<T>(key)
    if (cached !== null) {
      setMemoryValue(key, cached, Math.max(1, Math.floor(ttlSeconds)) * 1000)
      return cached
    }

    const fresh = await loader()
    void setKvValue(key, fresh, ttlSeconds)
    return fresh
  })().finally(() => {
    inFlightLoads.delete(key)
  })

  inFlightLoads.set(key, loadPromise)
  return loadPromise
}
