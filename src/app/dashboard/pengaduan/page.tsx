import type { Metadata } from 'next'

import { FarmerComplaintsView } from '@/components/dashboard/farmer-complaints-view'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Pengaduan & Klarifikasi',
  description: 'Daftar laporan pengaduan pesanan dan ruang klarifikasi petani.',
})

export default function FarmerComplaintsDashboardPage() {
  return <FarmerComplaintsView />
}
