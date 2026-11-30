import 'server-only'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '@/lib/env'
import * as schema from './schema'

const globalForDb = globalThis as unknown as {
  __pgPool?: Pool
}

function createPool(): Pool {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL belum dikonfigurasi')
  }
  return new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
  })
}

export function getDbPool(): Pool {
  if (!globalForDb.__pgPool) {
    globalForDb.__pgPool = createPool()
  }
  return globalForDb.__pgPool
}

export function getDb() {
  return drizzle(getDbPool(), { schema })
}

export type Database = ReturnType<typeof getDb>
