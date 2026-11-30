import { describe, expect, it } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { StorePreview } from './store-preview'

describe('StorePreview', () => {
  it('renders public store summary, commodity labels, and privacy notice without precise coordinates', () => {
    const html = renderToStaticMarkup(
      createElement(StorePreview, {
        storeName: 'Kebun Lembang Sejahtera',
        description: 'Menjual surplus tomat ceri dan sayuran dataran tinggi.',
        publicPickupNotes: 'Ambil di pos utama dekat pasar.',
        primaryCommodities: ['sayuran', 'buah'],
        publicAreaName: 'Lembang, Bandung Barat',
        isVerifiedFarmer: true,
      })
    )

    expect(html).toContain('Kebun Lembang Sejahtera')
    expect(html).toContain('Terverifikasi')
    expect(html).toContain('Lembang, Bandung Barat')
    expect(html).toContain('Sayuran')
    expect(html).toContain('Buah')
    expect(html).toContain('Hanya nama wilayah umum yang tampil di halaman publik')
    expect(html).not.toContain('-6.8167')
    expect(html).not.toContain('107.6167')
  })
})
