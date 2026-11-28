import { z } from 'zod'
import { ApiError } from '@/lib/api/errors'

function parseWithSchema<T>(schema: z.ZodType<T>, data: unknown, message: string): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new ApiError(400, message, 'VALIDATION_ERROR', z.flattenError(result.error))
  }
  return result.data
}

export function parseParams<T>(schema: z.ZodType<T>, params: unknown): T {
  return parseWithSchema(schema, params, 'Parameter URL tidak valid')
}

export function parseQuery<T>(
  schema: z.ZodType<T>,
  urlOrParams: URL | URLSearchParams | string
): T {
  const searchParams =
    typeof urlOrParams === 'string'
      ? new URL(urlOrParams, 'http://localhost').searchParams
      : urlOrParams instanceof URL
        ? urlOrParams.searchParams
        : urlOrParams

  const raw: Record<string, string> = {}
  for (const [key, value] of searchParams.entries()) {
    raw[key] = value
  }
  return parseWithSchema(schema, raw, 'Parameter kueri tidak valid')
}

export async function parseBody<T>(schema: z.ZodType<T>, request: Request): Promise<T> {
  let json: unknown
  try {
    json = await request.json()
  } catch {
    throw new ApiError(400, 'Body permintaan harus berupa JSON yang valid', 'INVALID_JSON')
  }
  return parseWithSchema(schema, json, 'Data permintaan tidak valid')
}
