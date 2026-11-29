import { describe, expect, it } from 'bun:test'
import { env, mergedEnvSchema } from './env'

describe('Environment validation', () => {
  it('validates loaded environment variables successfully', () => {
    expect(env.NODE_ENV).toBeDefined()
    expect(['development', 'production', 'test']).toContain(env.NODE_ENV)
    expect(typeof env.NEXT_PUBLIC_AUTH_RELAXED).toBe('boolean')
  })

  it('provides default values for app url', () => {
    expect(env.NEXT_PUBLIC_APP_URL).toBeDefined()
    expect(
      env.NEXT_PUBLIC_APP_URL.startsWith('http://') ||
        env.NEXT_PUBLIC_APP_URL.startsWith('https://')
    ).toBe(true)
  })

  it('blocks NEXT_PUBLIC_AUTH_RELAXED=true in production', () => {
    const result = mergedEnvSchema.safeParse({
      NODE_ENV: 'production',
      NEXT_PUBLIC_APP_URL: 'https://pangantani.id',
      NEXT_PUBLIC_AUTH_RELAXED: 'true',
    })
    expect(result.success).toBe(false)
  })

  it('enforces minimum 32 characters for NEON_AUTH_COOKIE_SECRET', () => {
    const shortResult = mergedEnvSchema.safeParse({
      NODE_ENV: 'development',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
      NEON_AUTH_COOKIE_SECRET: 'too-short',
    })
    expect(shortResult.success).toBe(false)

    const validResult = mergedEnvSchema.safeParse({
      NODE_ENV: 'development',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
      NEON_AUTH_COOKIE_SECRET: 'a'.repeat(32),
    })
    expect(validResult.success).toBe(true)
  })
})
