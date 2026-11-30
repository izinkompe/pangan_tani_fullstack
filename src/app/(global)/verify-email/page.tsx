import { Suspense } from 'react'
import type { Metadata } from 'next'
import { VerifyEmailView } from '@/components/auth/verify-email-view'
import { DynamicSuspenseContent } from '@/components/shared/dynamic-suspense-content'
import { Skeleton } from '@/components/ui/skeleton'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Verifikasi Email',
  description: 'Verifikasi alamat email akun PanganTani Anda.',
})

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<Skeleton className='mx-auto my-12 h-80 w-full max-w-md' />}>
      <DynamicSuspenseContent>
        <VerifyEmailView />
      </DynamicSuspenseContent>
    </Suspense>
  )
}
