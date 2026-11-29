import { afterEach, describe, expect, it } from 'bun:test'
import { z } from 'zod'
import { apiClient, parseResponseBody } from './client'
import { ApiError } from './errors'

const originalFetch = globalThis.fetch

afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('apiClient same-origin HTTP transport', () => {
  it('fetches same-origin JSON and validates response with Zod schema', async () => {
    let requestedUrl = ''
    globalThis.fetch = async (input) => {
      requestedUrl = String(input)
      return new Response(JSON.stringify({ id: 'off-001', commodityName: 'Tomat Ceri' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const Schema = z.object({ id: z.string(), commodityName: z.string() })
    const data = await apiClient('/api/offers/off-001', Schema, {
      params: { category: 'sayuran', empty: undefined },
    })

    expect(requestedUrl).toBe('http://localhost:3000/api/offers/off-001?category=sayuran')
    expect(data).toEqual({ id: 'off-001', commodityName: 'Tomat Ceri' })
  })

  it('throws ApiError with code and status for HTTP error responses', async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: 'Penawaran tidak ditemukan', code: 'NOT_FOUND' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })

    try {
      await apiClient('/api/offers/off-non-existent')
      expect(true).toBe(false)
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error.status).toBe(404)
      expect(error.code).toBe('NOT_FOUND')
    }
  })

  it('throws ApiError with VALIDATION_ERROR when schema mismatch occurs', async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ id: 'off-001' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })

    const StrictNumberSchema = z.object({
      id: z.number(),
    })
    try {
      await apiClient('/api/offers/off-001', StrictNumberSchema)
      expect(true).toBe(false)
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error.code).toBe('VALIDATION_ERROR')
      expect(error.status).toBe(500)
    }
  })

  it('rejects endpoints not starting with slash to prevent traversal', async () => {
    try {
      await apiClient('api/offers')
      expect(true).toBe(false)
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error.status).toBe(400)
      expect(error.code).toBe('INVALID_ENDPOINT')
    }
  })

  it('rejects protocol-relative endpoints to prevent SSRF', async () => {
    try {
      await apiClient('//evil.attacker.com/api/steal')
      expect(true).toBe(false)
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error.status).toBe(400)
      expect(error.code).toBe('INVALID_ENDPOINT')
    }
  })

  it('rejects absolute external urls to prevent open redirect', async () => {
    try {
      await apiClient('https://evil.attacker.com/api/data')
      expect(true).toBe(false)
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error.status).toBe(400)
      expect(error.code).toBe('INVALID_ENDPOINT')
    }
  })

  it('handles 204 No Content and empty response bodies without JSON SyntaxError', async () => {
    expect(await parseResponseBody(new Response(null, { status: 204 }))).toBeUndefined()
    expect(await parseResponseBody(new Response('', { status: 200 }))).toBeUndefined()
    expect(
      await parseResponseBody(new Response(JSON.stringify({ ok: true }), { status: 200 }))
    ).toEqual({
      ok: true,
    })
  })
})
