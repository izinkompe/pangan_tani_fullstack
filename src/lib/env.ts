import { z } from 'zod'

const httpUrlSchema = z
  .string()
  .url()
  .refine(
    (val) => {
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      } catch {
        return false
      }
    },
    { message: 'URL harus menggunakan protokol http atau https' }
  )

const postgresUrlSchema = z
  .string()
  .url()
  .refine(
    (val) => {
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:'
      } catch {
        return false
      }
    },
    { message: 'URL database harus menggunakan protokol postgres atau postgresql' }
  )

const baseServerSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_URL: httpUrlSchema.optional(),
  AUTH_SECRET: z.string().min(1).optional(),
  NEXTAUTH_URL: httpUrlSchema.optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).optional(),
  DEV_ALLOWED_ORIGINS: z.string().optional(),
  DATABASE_URL: postgresUrlSchema.optional(),
  NEON_AUTH_BASE_URL: httpUrlSchema.optional(),
  NEON_AUTH_COOKIE_SECRET: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  CLOUDFLARE_ACCOUNT_ID: z.string().min(1).optional(),
  CLOUDFLARE_API_TOKEN: z.string().min(1).optional(),
  CLOUDFLARE_KV_NAMESPACE_ID: z.string().min(1).optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  R2_PUBLIC_BUCKET: z.string().min(1).optional(),
  R2_PRIVATE_BUCKET: z.string().min(1).optional(),
  R2_PUBLIC_BASE_URL: httpUrlSchema.optional(),
  MIDTRANS_SERVER_KEY: z.string().min(1).optional(),
  MIDTRANS_IS_PRODUCTION: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
})

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: httpUrlSchema.default('http://localhost:3000'),
  NEXT_PUBLIC_API_URL: httpUrlSchema.optional(),
  NEXT_PUBLIC_AUTH_RELAXED: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  NEXT_PUBLIC_ENABLE_ADMIN_PAYOUT_UI: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
})

export const mergedEnvSchema = baseServerSchema.merge(clientSchema).superRefine((data, ctx) => {
  if (data.NODE_ENV === 'production' && data.NEXT_PUBLIC_AUTH_RELAXED) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['NEXT_PUBLIC_AUTH_RELAXED'],
      message: 'NEXT_PUBLIC_AUTH_RELAXED tidak boleh bernilai true pada mode production',
    })
  }

  if (data.NEON_AUTH_COOKIE_SECRET && data.NEON_AUTH_COOKIE_SECRET.length < 32) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['NEON_AUTH_COOKIE_SECRET'],
      message: 'NEON_AUTH_COOKIE_SECRET harus memiliki panjang minimal 32 karakter',
    })
  }

  if (data.NODE_ENV === 'production' && data.AUTH_SECRET && data.AUTH_SECRET.length < 32) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['AUTH_SECRET'],
      message: 'AUTH_SECRET harus memiliki panjang minimal 32 karakter pada mode production',
    })
  }
})

export type ServerEnv = z.infer<typeof baseServerSchema>
export type ClientEnv = z.infer<typeof clientSchema>
export type Env = z.infer<typeof mergedEnvSchema>

function validateEnv(): Env {
  const isServer = typeof window === 'undefined'

  if (isServer) {
    const parsed = mergedEnvSchema.safeParse(process.env)
    if (!parsed.success) {
      const formatted = parsed.error.format()
      console.error('Invalid environment variables:', formatted)
      throw new Error('Invalid environment variables: ' + JSON.stringify(formatted))
    }
    return parsed.data
  }

  const parsedClient = clientSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_AUTH_RELAXED: process.env.NEXT_PUBLIC_AUTH_RELAXED,
    NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI: process.env.NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI,
    NEXT_PUBLIC_ENABLE_ADMIN_PAYOUT_UI: process.env.NEXT_PUBLIC_ENABLE_ADMIN_PAYOUT_UI,
    NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY,
    NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION: process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION,
  })

  if (!parsedClient.success) {
    const formatted = parsedClient.error.format()
    console.error('Invalid client environment variables:', formatted)
    throw new Error('Invalid client environment variables: ' + JSON.stringify(formatted))
  }

  return {
    ...parsedClient.data,
    NODE_ENV: (process.env.NODE_ENV || 'development') as 'development' | 'production' | 'test',
  } as Env
}

export const env = validateEnv()
