import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { ExpiringOfferAlert, getExpiringOffers } from './expiring-offer-alert'

const NOW_MS = Date.parse('2026-11-28T10:00:00.000Z')

function buildOffer(overrides = {}) {
  return {
    id: 'offer-1',
    farmerId: 'farmer-1',
    farmerName: 'Pak Budi',
    commodityName: 'Tomat Merah',
    category: 'Sayur Buah',
    condition: 'surplus',
    harvestDate: '2026-11-28T06:00:00.000Z',
    availableStockKg: 10,
    reservedStockKg: 0,
    soldStockKg: 0,
    unfitStockKg: 0,
    pricePerKg: 15000,
    orderDeadline: '2026-11-28T16:00:00.000Z',
    pickupAddressArea: 'Lembang',
    pickupScheduleSlots: [],
    photos: [],
    status: 'active',
    createdAt: '2026-11-28T06:00:00.000Z',
    updatedAt: '2026-11-28T06:00:00.000Z',
    ...overrides,
  }
}

describe('ExpiringOfferAlert', () => {
  it('filters only active offers expiring within 12 hours with available stock', () => {
    const offers = [
      buildOffer({ id: 'soon', orderDeadline: '2026-11-28T15:00:00.000Z' }),
      buildOffer({ id: 'later', orderDeadline: '2026-11-29T15:00:00.000Z' }),
      buildOffer({ id: 'empty', availableStockKg: 0 }),
      buildOffer({ id: 'draft', status: 'draft' }),
    ]

    const result = getExpiringOffers(offers, NOW_MS)
    assert.deepEqual(
      result.map((item) => item.id),
      ['soon']
    )
  })

  it('renders alert banner when expiring offers exist and nothing otherwise', () => {
    const withAlert = renderToStaticMarkup(
      createElement(ExpiringOfferAlert, {
        offers: [buildOffer()],
        nowMs: NOW_MS,
      })
    )
    assert.match(withAlert, /penawaran akan berakhir/)
    assert.match(withAlert, /Tomat Merah/)

    const empty = renderToStaticMarkup(
      createElement(ExpiringOfferAlert, {
        offers: [buildOffer({ orderDeadline: '2026-11-30T10:00:00.000Z' })],
        nowMs: NOW_MS,
      })
    )
    assert.equal(empty, '')
  })
})
