import type { z } from 'zod'
import { ApiError } from './errors'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'

export interface FetchOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>
  silentStatuses?: number[]
}

function getBaseOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return new URL(env.NEXT_PUBLIC_APP_URL).origin
}

function validateEndpoint(endpoint: string): URL {
  if (!endpoint.startsWith('/') || endpoint.startsWith('//')) {
    throw new ApiError(
      400,
      'Endpoint tidak valid: harus berupa path relatif yang diawali dengan satu karakter slash',
      'INVALID_ENDPOINT'
    )
  }

  const expectedOrigin = getBaseOrigin()
  const resolvedUrl = new URL(endpoint, expectedOrigin)

  if (resolvedUrl.origin !== expectedOrigin) {
    throw new ApiError(400, 'Origin endpoint tidak diizinkan', 'INVALID_ORIGIN')
  }

  return resolvedUrl
}

function appendQueryParams(
  url: URL,
  params?: Record<string, string | number | boolean | undefined>
): void {
  if (!params) return
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined) {
      url.searchParams.set(key, String(val))
    }
  }
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let errorData: { message?: string; code?: string; details?: unknown } = {}
  try {
    errorData = (await response.json()) as { message?: string; code?: string; details?: unknown }
  } catch {
    errorData = { message: response.statusText }
  }
  return new ApiError(
    response.status,
    errorData.message || 'Terjadi kesalahan pada permintaan data',
    errorData.code || 'HTTP_' + response.status,
    errorData.details
  )
}

function logRequestError(endpoint: string, err: unknown, silentStatuses?: number[]): void {
  const sanitizedEndpoint = endpoint.split('?')[0]
  const log = typeof window !== 'undefined' ? logger.warn.bind(logger) : logger.error.bind(logger)

  if (err instanceof ApiError) {
    if (silentStatuses?.includes(err.status)) return
    log(
      { endpoint: sanitizedEndpoint, status: err.status, code: err.code },
      'API Error: ' + err.message
    )
    return
  }

  if (err instanceof Error) {
    log({ endpoint: sanitizedEndpoint }, 'Unexpected Error: ' + err.message)
  }
}

export async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined
  }
  const text = await response.text()
  if (!text.trim()) {
    return undefined
  }
  return JSON.parse(text)
}

export async function apiClient<T>(
  endpoint: string,
  schema?: z.ZodType<T>,
  options: FetchOptions = {}
): Promise<T> {
  try {
    const url = validateEndpoint(endpoint)
    const { params, headers, silentStatuses: _silentStatuses, ...restOptions } = options

    appendQueryParams(url, params)

    const isFormData = typeof FormData !== 'undefined' && restOptions.body instanceof FormData
    const mergedHeaders: Record<string, string> = {
      Accept: 'application/json',
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(headers as Record<string, string> | undefined),
    }

    const response = await fetch(url.toString(), {
      credentials: 'include',
      headers: mergedHeaders,
      ...restOptions,
    })

    if (!response.ok) {
      throw await parseErrorResponse(response)
    }

    const rawData = await parseResponseBody(response)

    if (!schema) {
      return rawData as T
    }

    const parseResult = schema.safeParse(rawData)
    if (!parseResult.success) {
      throw new ApiError(
        500,
        'Format respons data tidak sesuai dengan skema yang diharapkan',
        'VALIDATION_ERROR',
        parseResult.error.format()
      )
    }

    return parseResult.data
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err
    }
    logRequestError(endpoint, err, options.silentStatuses)
    throw err
  }
}
