import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { CreateNeedRequestSchema, FarmerNeedResponseRequestSchema } from '@/types/api/needs-board'
import { CreateNeedBodySchema, SaveNeedResponseBodySchema } from './needs-board.dto'

describe('needs-board DTO alignment', () => {
  it('accepts frontend CreateNeedRequestSchema payloads', () => {
    const payload = {
      commodityName: 'Tomat Ceri',
      category: 'sayuran',
      neededQuantityKg: 15.5,
      maxPricePerKg: 18000,
      targetDate: '2026-12-05',
      targetArea: 'Bandung',
      notes: 'Segar tanpa cacat',
    }
    assert.equal(CreateNeedRequestSchema.safeParse(payload).success, true)
    assert.equal(CreateNeedBodySchema.safeParse(payload).success, true)
  })

  it('accepts frontend FarmerNeedResponseRequestSchema payloads', () => {
    const payload = {
      offerId: '11111111-1111-4111-8111-111111111111',
      offeredQuantityKg: 10,
      offeredPricePerKg: 15000,
      availableDate: '2026-12-01',
      message: 'Siap kirim besok pagi',
    }
    assert.equal(FarmerNeedResponseRequestSchema.safeParse(payload).success, true)
    assert.equal(SaveNeedResponseBodySchema.safeParse(payload).success, true)
  })
})
