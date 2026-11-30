import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { DistributionAnalytics } from './distribution-analytics'

describe('DistributionAnalytics', () => {
  it('renders KPI cards and semantic commodity table', () => {
    const html = renderToStaticMarkup(
      createElement(DistributionAnalytics, {
        report: {
          totalDistributedKg: 85.5,
          completedOrdersCount: 3,
          activeStockKg: 20,
          unfitStockKg: 1.5,
          byCommodity: [
            {
              commodityName: 'Tomat Merah',
              distributedKg: 85.5,
              completedOrdersCount: 3,
              activeStockKg: 20,
              unfitStockKg: 1.5,
            },
          ],
        },
      })
    )
    assert.match(html, /Pangan Tersalurkan/)
    assert.match(html, /Tomat Merah/)
    assert.match(html, /<table/)
  })
})
