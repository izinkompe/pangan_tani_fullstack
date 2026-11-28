import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { filterNeedsBoard } from './farmer-needs-board-view'

const NEEDS = [
  {
    id: 'n1',
    buyerId: 'b1',
    commodityName: 'Tomat',
    category: 'sayuran',
    neededQuantityKg: 10,
    fulfilledQuantityKg: 0,
    targetArea: 'Lembang',
    targetDate: '2026-12-01T08:00:00.000Z',
    status: 'open',
    createdAt: '2026-11-28T06:00:00.000Z',
  },
  {
    id: 'n2',
    buyerId: 'b2',
    commodityName: 'Apel',
    category: 'buah',
    neededQuantityKg: 20,
    fulfilledQuantityKg: 0,
    targetArea: 'Batu',
    targetDate: '2026-12-10T08:00:00.000Z',
    status: 'open',
    createdAt: '2026-11-28T06:00:00.000Z',
  },
]

describe('filterNeedsBoard', () => {
  it('filters by areaName and neededBy date', () => {
    const byArea = filterNeedsBoard(NEEDS, {
      categoryFilter: 'all',
      areaFilter: 'Lembang',
      dateFilter: '',
      matchStoreOnly: false,
      storeCommodities: [],
    })
    assert.deepEqual(
      byArea.map((n) => n.id),
      ['n1']
    )

    const byDate = filterNeedsBoard(NEEDS, {
      categoryFilter: 'all',
      areaFilter: 'all',
      dateFilter: '2026-12-05',
      matchStoreOnly: false,
      storeCommodities: [],
    })
    assert.deepEqual(
      byDate.map((n) => n.id),
      ['n1']
    )
  })
})
