import 'server-only'
import Cloudflare from 'cloudflare'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

const KV_PREFIX = 'pt:v1'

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
    cachedClient = new Cloudflare({ apiToken: env.CLOUDFLARE_API_TOKEN })
  }
  return cachedClient
}

export function buildKvKey(...segments: string[]): string {
  const clean = segments.map((segment) => segment.replace(/[^a-zA-Z0-9:_-]/g, '_'))
  return [KV_PREFIX, ...clean].join(':')
}

export async function getKvValue<T>(key: string): Promise<T | null> {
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
    return JSON.parse(text) as T
  } catch (error) {
    logger.warn(
      { key, err: error instanceof Error ? error.message : 'kv_read_error' },
      'KV read failed'
    )
    return null
  }
}

export async function setKvValue<T>(key: string, value: T, ttlSeconds = 60): Promise<boolean> {
  const client = getClient()
  if (!client || !env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_KV_NAMESPACE_ID) {
    return false
  }

  try {
    await client.kv.namespaces.values.update(key, {
      account_id: env.CLOUDFLARE_ACCOUNT_ID,
      namespace_id: env.CLOUDFLARE_KV_NAMESPACE_ID,
      value: JSON.stringify(value),
      expiration_ttl: Math.max(60, Math.floor(ttlSeconds)),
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
    logger.warn(
      { key, err: error instanceof Error ? error.message : 'kv_delete_error' },
      'KV delete failed'
    )
    return false
  }
}

export async function getOrSetKvCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<T> {
  const cached = await getKvValue<T>(key)
  if (cached !== null) {
    return cached
  }

  const fresh = await loader()
  void setKvValue(key, fresh, ttlSeconds)
  return fresh
}
