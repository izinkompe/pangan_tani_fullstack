import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { FarmerVerificationBanner } from './farmer-verification-banner'

describe('FarmerVerificationBanner', () => {
  it('renders nothing when farmer is verified', () => {
    const html = renderToStaticMarkup(createElement(FarmerVerificationBanner, { isVerified: true }))
    assert.equal(html, '')
  })

  it('renders revision action when verificationStatus is revision_needed', () => {
    const html = renderToStaticMarkup(
      createElement(FarmerVerificationBanner, {
        isVerified: false,
        verificationStatus: 'revision_needed',
        context: 'offers',
      })
    )
    assert.match(html, /Berkas verifikasi perlu revisi/)
    assert.match(html, /Revisi Berkas/)
    assert.match(html, /\/dashboard\/verifikasi/)
  })

  it('renders pending heading by default when unverified', () => {
    const html = renderToStaticMarkup(
      createElement(FarmerVerificationBanner, {
        isVerified: false,
        verificationStatus: 'pending',
      })
    )
    assert.match(html, /Menunggu verifikasi Admin/)
    assert.match(html, /Status Verifikasi/)
  })
})
