import type { Metadata } from 'next'

import { FarmerHarvestsView } from '@/components/dashboard/farmer-harvests-view'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Catatan Panen',
  description: 'Catat hasil panen per kebun dan alokasikan stok ke penawaran.',
})

export default function FarmerHarvestsDashboardPage() {
  return <FarmerHarvestsView />
}
