import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { PayoutHistory } from './payout-history'

describe('PayoutHistory', () => {
  it('renders nothing when featureEnabled is false', () => {
    const html = renderToStaticMarkup(
      createElement(PayoutHistory, {
        history: { featureEnabled: false, items: [] },
      })
    )
    assert.equal(html, '')
  })

  it('distinguishes paid settlement vs completed vs payout_paid statuses', () => {
    const html = renderToStaticMarkup(
      createElement(PayoutHistory, {
        history: {
          featureEnabled: true,
          items: [
            {
              id: 'p1',
              orderId: 'o1',
              commodityName: 'Tomat Merah',
              grossAmountIdr: 100000,
              netAmountIdr: 100000,
              status: 'paid',
              settledAt: '2026-11-28T08:00:00.000Z',
            },
            {
              id: 'p2',
              orderId: 'o2',
              commodityName: 'Cabai Rawit',
              grossAmountIdr: 200000,
              netAmountIdr: 200000,
              status: 'payout_paid',
              settledAt: '2026-11-28T09:00:00.000Z',
            },
          ],
        },
      })
    )
    assert.match(html, /Terbayar \(Settlement\)/)
    assert.match(html, /Dana Disalurkan/)
  })
})
