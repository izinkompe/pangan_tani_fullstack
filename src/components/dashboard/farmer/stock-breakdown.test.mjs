import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { StockBreakdown } from './stock-breakdown'

describe('StockBreakdown', () => {
  it('renders compact variant and hides unfit stock when zero', () => {
    const html = renderToStaticMarkup(
      createElement(StockBreakdown, {
        availableStockKg: 20,
        reservedStockKg: 5,
        soldStockKg: 10,
        unfitStockKg: 0,
      })
    )
    assert.match(html, /Tersedia/)
    assert.match(html, /Dipesan/)
    assert.match(html, /Terjual/)
    assert.doesNotMatch(html, /Tidak Layak/)
  })

  it('renders unfit stock when greater than zero and supports detailed variant', () => {
    const html = renderToStaticMarkup(
      createElement(StockBreakdown, {
        availableStockKg: 12,
        reservedStockKg: 3,
        soldStockKg: 8,
        unfitStockKg: 2,
        variant: 'detailed',
      })
    )
    assert.match(html, /Tersedia/)
    assert.match(html, /Dipesan/)
    assert.match(html, /Terjual/)
    assert.match(html, /Tidak Layak/)
  })
})
