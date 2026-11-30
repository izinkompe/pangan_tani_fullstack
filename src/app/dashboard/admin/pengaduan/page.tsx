import { Suspense } from 'react'
import type { Metadata } from 'next'
import { AdminPengaduanView } from '@/components/dashboard/admin-pengaduan-view'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata: Metadata = {
  title: 'Pusat Pengaduan & Sengketa | Dashboard Admin PanganTani',
  description:
    'Pusat investigasi keluhan serah terima komoditas, fasilitasi klarifikasi, dan manajemen pengembalian dana (refund)',
}

export default function AdminPengaduanPage() {
  return (
    <Suspense fallback={<Skeleton className='h-64 w-full' />}>
      <AdminPengaduanView />
    </Suspense>
  )
}
