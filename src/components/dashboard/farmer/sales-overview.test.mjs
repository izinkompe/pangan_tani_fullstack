import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { SalesOverview } from './sales-overview'

describe('SalesOverview', () => {
  it('renders nothing when featureEnabled is false', () => {
    const html = renderToStaticMarkup(
      createElement(SalesOverview, {
        summary: {
          featureEnabled: false,
          grossSalesIdr: 0,
          refundTotalIdr: 0,
          gatewayFeeIdr: 0,
          netEntitlementIdr: 0,
          disbursedPayoutIdr: 0,
          pendingSettlementIdr: 0,
        },
      })
    )
    assert.equal(html, '')
  })

  it('renders separated financial metrics when featureEnabled is true', () => {
    const html = renderToStaticMarkup(
      createElement(SalesOverview, {
        summary: {
          featureEnabled: true,
          grossSalesIdr: 500000,
          refundTotalIdr: 50000,
          gatewayFeeIdr: 0,
          netEntitlementIdr: 450000,
          disbursedPayoutIdr: 0,
          pendingSettlementIdr: 450000,
        },
      })
    )
    assert.match(html, /Hak Bersih Petani/)
    assert.match(html, /Sudah Dicairkan/)
    assert.match(html, /Menunggu Pencairan/)
  })
})
