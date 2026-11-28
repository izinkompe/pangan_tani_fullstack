import type { Metadata } from 'next'

import { FarmerVerificationView } from '@/components/dashboard/farmer-verification-view'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Verifikasi Akun',
  description: 'Status verifikasi identitas dan dokumen kebun petani.',
})

export default function FarmerVerificationDashboardPage() {
  return <FarmerVerificationView />
}
