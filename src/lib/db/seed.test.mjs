import { describe, expect, test } from 'bun:test'
import { SEED_IDS } from './seed/ids'
import { SEED_CARBON_FACTORS, SEED_USERS } from './seed/reference-and-users'
import { seedAll } from './seed/run-all'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

describe('database seeder integrity', () => {
  test('SEED_IDS contains only unique valid v4 UUIDs', () => {
    const values = Object.values(SEED_IDS)
    const uniqueValues = new Set(values)
    expect(uniqueValues.size).toBe(values.length)
    for (const id of values) {
      expect(id).toMatch(UUID_REGEX)
    }
  })

  test('SEED_USERS covers buyer, farmer, and admin roles with unique emails', () => {
    const roles = new Set(SEED_USERS.map((u) => u.role))
    const emails = new Set(SEED_USERS.map((u) => u.email))
    expect(roles).toEqual(new Set(['buyer', 'farmer', 'admin']))
    expect(emails.size).toBe(SEED_USERS.length)
  })

  test('SEED_CARBON_FACTORS has unique categories and positive factors', () => {
    const categories = new Set(SEED_CARBON_FACTORS.map((c) => c.category))
    expect(categories.size).toBe(SEED_CARBON_FACTORS.length)
    for (const factor of SEED_CARBON_FACTORS) {
      expect(Number(factor.co2eKgPerKg)).toBeGreaterThan(0)
    }
  })

  test('seedAll inserts records into all 35 application and auth tables', async () => {
    const insertedTables = []
    const mockDb = {
      insert(table) {
        insertedTables.push(table)
        return {
          values() {
            return {
              onConflictDoNothing: async () => [],
            }
          },
        }
      },
    }

    await seedAll(mockDb, new Date('2026-11-28T10:00:00.000Z'))
    expect(insertedTables.length).toBe(35)
    expect(new Set(insertedTables).size).toBe(35)
  })
})
