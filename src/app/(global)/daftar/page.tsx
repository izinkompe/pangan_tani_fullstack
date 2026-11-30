import { Suspense } from 'react'
import type { Metadata } from 'next'
import { BuyerAuthPageView } from '@/components/auth/buyer-auth-page-view'
import { DynamicSuspenseContent } from '@/components/shared/dynamic-suspense-content'
import { Skeleton } from '@/components/ui/skeleton'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Daftar Akun',
  description: 'Daftar akun pembeli PanganTani.',
})

export default function DaftarPage() {
  return (
    <Suspense fallback={<Skeleton className='mx-auto my-12 h-96 w-full max-w-md' />}>
      <DynamicSuspenseContent>
        <BuyerAuthPageView defaultTab='register' />
      </DynamicSuspenseContent>
    </Suspense>
  )
}
