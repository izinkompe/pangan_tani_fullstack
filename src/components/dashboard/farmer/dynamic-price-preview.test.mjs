import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { DynamicPricePreview } from './dynamic-price-preview'

describe('DynamicPricePreview', () => {
  it('renders dynamic price schedule steps for valid rules', () => {
    const html = renderToStaticMarkup(
      createElement(DynamicPricePreview, {
        rule: {
          startPrice: 20000,
          minPrice: 12000,
          dropIntervalHours: 4,
          dropAmount: 2000,
        },
        startsAt: '2026-11-28T08:00:00.000Z',
        orderDeadline: '2026-11-29T08:00:00.000Z',
      })
    )
    assert.match(html, /Simulasi Penurunan Harga Otomatis/)
    assert.match(html, /Harga awal/)
    assert.match(html, /20\.000/)
  })

  it('renders nothing when minPrice exceeds startPrice', () => {
    const html = renderToStaticMarkup(
      createElement(DynamicPricePreview, {
        rule: {
          startPrice: 10000,
          minPrice: 15000,
          dropIntervalHours: 4,
          dropAmount: 1000,
        },
      })
    )
    assert.equal(html, '')
  })
})
