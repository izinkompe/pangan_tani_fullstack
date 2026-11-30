import type { Metadata } from 'next'

import { FarmerReportsView } from '@/components/dashboard/farmer-reports-view'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Laporan Pangan',
  description: 'Laporan pangan tersalurkan dan ringkasan penyaluran dana petani.',
})

export default function FarmerReportsDashboardPage() {
  return <FarmerReportsView />
}
