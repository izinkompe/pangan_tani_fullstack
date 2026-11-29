import { describe, expect, it } from 'bun:test'
import { z } from 'zod'
import { ApiError } from '@/lib/api/errors'
import { OrderIdParamsSchema } from '@/lib/server/orders/orders.dto'
import { handleRouteError } from './error-handler'
import { parseBody, parseParams, parseQuery } from './validate'

describe('HTTP DTO validators and error handler', () => {
  it('validates params, query, and JSON body with Zod schemas', async () => {
    const validId = '00000000-0000-4000-8000-000000000001'
    expect(parseParams(OrderIdParamsSchema, { id: validId })).toEqual({ id: validId })

    const QuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(50) })
    expect(parseQuery(QuerySchema, 'http://localhost:3000/api/offers?limit=20')).toEqual({
      limit: 20,
    })

    const BodySchema = z.object({ name: z.string().min(2) })
    const req = new Request('http://localhost:3000/api/test', {
      method: 'POST',
      body: JSON.stringify({ name: 'Tomat' }),
    })
    expect(await parseBody(BodySchema, req)).toEqual({ name: 'Tomat' })
  })

  it('keeps field and form errors in the validation response', async () => {
    const response = handleRouteError(OrderIdParamsSchema.safeParse({ id: 'invalid' }).error)
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      message: 'Data permintaan tidak valid',
      code: 'VALIDATION_ERROR',
      details: {
        formErrors: [],
        fieldErrors: { id: ['ID pesanan harus berupa UUID yang valid'] },
      },
    })

    expect(() => parseParams(OrderIdParamsSchema, { id: 123 })).toThrow(
      expect.objectContaining({
        status: 400,
        code: 'VALIDATION_ERROR',
        details: {
          formErrors: [],
          fieldErrors: { id: ['Invalid input: expected string, received number'] },
        },
      })
    )

    expect(() => parseParams(OrderIdParamsSchema, null)).toThrow(
      expect.objectContaining({
        status: 400,
        code: 'VALIDATION_ERROR',
        details: {
          formErrors: ['Invalid input: expected object, received null'],
          fieldErrors: {},
        },
      })
    )
  })

  it('maps ApiError, ZodError, and Postgres codes to safe HTTP responses', async () => {
    const apiRes = handleRouteError(new ApiError(403, 'Ditolak', 'FORBIDDEN'))
    expect(apiRes.status).toBe(403)
    expect(await apiRes.json()).toEqual({ message: 'Ditolak', code: 'FORBIDDEN' })

    const pgDupRes = handleRouteError({ code: '23505' })
    expect(pgDupRes.status).toBe(409)
    expect((await pgDupRes.json()).code).toBe('CONFLICT')

    const pgCheckRes = handleRouteError({ cause: { code: '23514' } })
    expect(pgCheckRes.status).toBe(400)
    expect((await pgCheckRes.json()).code).toBe('CONSTRAINT_VIOLATION')

    const unknownRes = handleRouteError(new Error('secret stack trace'))
    expect(unknownRes.status).toBe(500)
    const body = await unknownRes.json()
    expect(body.code).toBe('INTERNAL_SERVER_ERROR')
    expect(body.message).not.toContain('secret stack trace')
  })
})
