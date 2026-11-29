import { Suspense } from 'react'
import type { Metadata } from 'next'
import { AdminVerifikasiView } from '@/components/dashboard/admin-verifikasi-view'
import { DynamicSuspenseContent } from '@/components/shared/dynamic-suspense-content'
import { Skeleton } from '@/components/ui/skeleton'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Verifikasi Petani',
  description: 'Antrean tinjauan verifikasi akun dan dokumen petani PanganTani.',
})

export default function AdminVerificationPage() {
  return (
    <Suspense fallback={<Skeleton className='h-64 w-full' />}>
      <DynamicSuspenseContent>
        <AdminVerifikasiView />
      </DynamicSuspenseContent>
    </Suspense>
  )
}
