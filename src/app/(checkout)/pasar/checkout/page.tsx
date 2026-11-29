import { Suspense } from 'react'
import type { Metadata } from 'next'
import { CheckoutReservationView } from '@/components/checkout/checkout-reservation-view'
import { CheckoutSkeleton } from '@/components/checkout/checkout-skeleton'
import { DynamicSuspenseContent } from '@/components/shared/dynamic-suspense-content'
import { buildNoIndexMetadata } from '@/lib/seo'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Konfirmasi Checkout',
  description: 'Tinjau berat pesanan, jadwal ambil mandiri, dan buat reservasi stok panen.',
})

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <DynamicSuspenseContent>
        <CheckoutReservationView />
      </DynamicSuspenseContent>
    </Suspense>
  )
}
