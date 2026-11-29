import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { OrderListQuerySchema } from './orders.dto'

describe('orders.dto OrderListQuerySchema', () => {
  it('accepts optional date, farmId, status, limit, and offset filters', () => {
    const valid = OrderListQuerySchema.safeParse({
      status: 'processing',
      date: '2026-11-28',
      farmId: '11111111-1111-4111-8111-111111111111',
      limit: '20',
      offset: '0',
    })
    assert.equal(valid.success, true)
    assert.equal(valid.data.limit, 20)
  })

  it('rejects invalid date format or non-UUID farmId', () => {
    const invalidDate = OrderListQuerySchema.safeParse({ date: '28-11-2026' })
    assert.equal(invalidDate.success, false)

    const invalidFarm = OrderListQuerySchema.safeParse({ farmId: 'abc' })
    assert.equal(invalidFarm.success, false)
  })
})
