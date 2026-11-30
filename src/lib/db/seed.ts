import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { z } from 'zod'
import { env } from '../env'
import * as schema from './schema'
import type { SeedDb } from './seed/reference-and-users'
import { seedAll } from './seed/run-all'

async function seedAdmin(db: SeedDb, email: string) {
  const [user] = await db
    .select()
    .from(schema.neonAuthUser)
    .where(eq(schema.neonAuthUser.email, email))
    .limit(1)

  if (!user || !user.emailVerified) {
    throw new Error('Akun Neon Auth dengan email terverifikasi tidak ditemukan')
  }

  await db
    .insert(schema.userProfiles)
    .values({ userId: user.id, name: user.name, email: user.email, role: 'admin' })
    .onConflictDoUpdate({
      target: schema.userProfiles.userId,
      set: { role: 'admin' },
    })
}

async function runSeed() {
  if (env.NODE_ENV === 'production') {
    throw new Error('Seed database tidak boleh dijalankan pada mode production')
  }

  const connectionString = env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL belum diatur')
  }

  const pool = new Pool({ connectionString })
  const db = drizzle(pool, { schema })

  try {
    if (process.argv[2] === '--admin') {
      const email = z.email().parse(process.argv[3])
      await seedAdmin(db, email)
      console.log('Peran admin berhasil disiapkan.')
      return
    }

    await seedAll(db)
    console.log('Seed seluruh tabel database PanganTani selesai secara idempoten.')
  } finally {
    await pool.end()
  }
}

void runSeed()
