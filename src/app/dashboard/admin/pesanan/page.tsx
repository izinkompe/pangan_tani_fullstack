import { Suspense } from 'react'
import type { Metadata } from 'next'
import { AdminPesananView } from '@/components/dashboard/admin-pesanan-view'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata: Metadata = {
  title: 'Monitoring Pesanan | Dashboard Admin PanganTani',
  description:
    'Pusat pemantauan alur transaksi pesanan, jadwal serah terima, dan audit pesanan komoditas',
}

export default function AdminPesananPage() {
  return (
    <Suspense fallback={<Skeleton className='h-64 w-full' />}>
      <AdminPesananView />
    </Suspense>
  )
}
