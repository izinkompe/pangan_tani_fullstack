import { env } from './src/lib/env'
import type { NextConfig } from 'next'

const r2Origin = env.R2_PUBLIC_BASE_URL ? new URL(env.R2_PUBLIC_BASE_URL).origin : ''
const imgSrcSources = [
  "'self'",
  'data:',
  'blob:',
  'https://images.unsplash.com',
  'https://tile.openstreetmap.org',
  r2Origin,
]
  .filter(Boolean)
  .join(' ')

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://app.sandbox.midtrans.com https://app.midtrans.com",
  "style-src 'self' 'unsafe-inline' https://app.sandbox.midtrans.com https://app.midtrans.com",
  `img-src ${imgSrcSources}`,
  "font-src 'self' data:",
  "connect-src 'self' https:",
  "frame-src 'self' https://app.sandbox.midtrans.com https://app.midtrans.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const securityHeaders = [
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self)',
  },
  {
    key: 'Content-Security-Policy',
    value: contentSecurityPolicy,
  },
  ...(env.NODE_ENV === 'production'
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : []),
]

const appHostname = new URL(env.NEXT_PUBLIC_APP_URL).hostname
const configuredDevOrigins = (env.DEV_ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean)
const devOrigins = Array.from(
  new Set([...configuredDevOrigins, '*.local', 'localhost', '127.0.0.1', appHostname])
)

const r2RemotePatterns: NonNullable<NextConfig['images']>['remotePatterns'] = env.R2_PUBLIC_BASE_URL
  ? [
      {
        protocol: 'https',
        hostname: new URL(env.R2_PUBLIC_BASE_URL).hostname,
        pathname: '/**',
      },
    ]
  : []

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigins,
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/photo-**',
      },
      ...r2RemotePatterns,
    ],
  },
  headers: async () => [
    {
      source: '/:path*',
      headers: securityHeaders,
    },
  ],
  logging: {
    fetches: {
      fullUrl: process.env.NODE_ENV !== 'production',
      hmrRefreshes: true,
    },
    incomingRequests: true,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
