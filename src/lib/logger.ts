import pino from 'pino'
import { env } from './env'

export const logger = pino({
  level: env.LOG_LEVEL || (env.NODE_ENV === 'production' ? 'info' : 'debug'),
  browser: {
    asObject: true,
  },
  redact: [
    'password',
    '*.password',
    'token',
    '*.token',
    'authorization',
    '*.authorization',
    'headers.authorization',
    'cookie',
    '*.cookie',
    'headers.cookie',
    'idCardNumber',
    '*.idCardNumber',
    'bankAccountNumber',
    '*.bankAccountNumber',
    'accountNumber',
    '*.accountNumber',
    'phone',
    '*.phone',
    'otpCode',
    '*.otpCode',
    'verificationUrl',
    '*.verificationUrl',
    'secret',
    '*.secret',
    'apiKey',
    '*.apiKey',
    'SMTP_PASS',
    '*.SMTP_PASS',
    'DATABASE_URL',
    '*.DATABASE_URL',
    'CRON_SECRET',
    '*.CRON_SECRET',
    'CLOUDFLARE_API_TOKEN',
    '*.CLOUDFLARE_API_TOKEN',
    'R2_SECRET_ACCESS_KEY',
    '*.R2_SECRET_ACCESS_KEY',
    'NEON_AUTH_COOKIE_SECRET',
    '*.NEON_AUTH_COOKIE_SECRET',
    'MIDTRANS_SERVER_KEY',
    '*.MIDTRANS_SERVER_KEY',
    'signature_key',
    '*.signature_key',
    'signatureKey',
    '*.signatureKey',
    'snapToken',
    '*.snapToken',
  ],
})

export function getRequestId(request?: Request): string {
  const incoming = request?.headers.get('x-request-id')?.trim()
  return incoming && incoming.length <= 128 ? incoming : crypto.randomUUID()
}

export function createRequestLogger(requestId: string) {
  return logger.child({ requestId })
}

export type Logger = typeof logger
