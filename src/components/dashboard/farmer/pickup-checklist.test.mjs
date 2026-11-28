import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { PickupChecklist } from './pickup-checklist'

describe('PickupChecklist', () => {
  it('renders preparation checklist items and readiness counter', () => {
    const html = renderToStaticMarkup(createElement(PickupChecklist, { orderId: 'ord-1' }))
    assert.match(html, /Daftar Periksa Persiapan/)
    assert.match(html, /0\/4 siap/)
    assert.match(html, /Berat timbangan aktual/)
  })
})
