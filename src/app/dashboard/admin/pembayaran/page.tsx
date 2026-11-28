import { Suspense } from 'react'
import type { Metadata } from 'next'
import { AdminPembayaranView } from '@/components/dashboard/admin-pembayaran-view'
import { Skeleton } from '@/components/ui/skeleton'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Monitoring Pembayaran',
  description: 'Pusat pemantauan gateway pembayaran dan rekonsiliasi transaksi operasional.',
})

export default function AdminPembayaranPage() {
  return (
    <Suspense fallback={<Skeleton className='h-64 w-full' />}>
      <AdminPembayaranView />
    </Suspense>
  )
}
