import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { getMatchedNeeds } from './matched-needs'

describe('getMatchedNeeds', () => {
  it('matches open needs by active offer or store commodities and sorts by neededBy', () => {
    const needs = [
      {
        id: 'n1',
        buyerId: 'b1',
        commodityName: 'Tomat Merah',
        category: 'sayuran',
        neededQuantityKg: 20,
        fulfilledQuantityKg: 0,
        targetArea: 'Lembang',
        targetDate: '2026-12-05T08:00:00.000Z',
        status: 'open',
        createdAt: '2026-11-28T06:00:00.000Z',
      },
      {
        id: 'n2',
        buyerId: 'b2',
        commodityName: 'Jeruk Garut',
        category: 'buah',
        neededQuantityKg: 15,
        fulfilledQuantityKg: 0,
        targetArea: 'Garut',
        targetDate: '2026-12-01T08:00:00.000Z',
        status: 'open',
        createdAt: '2026-11-28T06:00:00.000Z',
      },
      {
        id: 'n3',
        buyerId: 'b3',
        commodityName: 'Beras Pandan',
        category: 'padi-biji',
        neededQuantityKg: 50,
        fulfilledQuantityKg: 0,
        targetArea: 'Cianjur',
        targetDate: '2026-12-02T08:00:00.000Z',
        status: 'open',
        createdAt: '2026-11-28T06:00:00.000Z',
      },
    ]

    const offers = [
      {
        id: 'o1',
        farmerId: 'f1',
        farmerName: 'Pak Budi',
        commodityName: 'Jeruk Garut',
        category: 'buah',
        condition: 'surplus',
        harvestDate: '2026-11-28T06:00:00.000Z',
        availableStockKg: 30,
        reservedStockKg: 0,
        soldStockKg: 0,
        unfitStockKg: 0,
        pricePerKg: 18000,
        orderDeadline: '2026-12-02T06:00:00.000Z',
        pickupAddressArea: 'Garut',
        pickupScheduleSlots: [],
        photos: [],
        status: 'active',
        createdAt: '2026-11-28T06:00:00.000Z',
        updatedAt: '2026-11-28T06:00:00.000Z',
      },
    ]

    const matched = getMatchedNeeds(needs, offers, ['sayuran'])
    assert.deepEqual(
      matched.map((item) => item.id),
      ['n2', 'n1']
    )
  })
})
