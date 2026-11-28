import Link from 'next/link'
import { ClockAlert } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { formatWeightKg } from '@/lib/format'
import type { Offer } from '@/types/api/offers'

const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000

export function getExpiringOffers(offers: Offer[], nowMs = Date.now()): Offer[] {
  return offers.filter((offer) => {
    if (offer.status !== 'active' || offer.availableStockKg <= 0) return false
    const deadlineMs = new Date(offer.orderDeadline).getTime()
    if (!Number.isFinite(deadlineMs)) return false
    const remainingMs = deadlineMs - nowMs
    return remainingMs > 0 && remainingMs <= TWELVE_HOURS_MS
  })
}

export function ExpiringOfferAlert({ offers, nowMs }: { offers: Offer[]; nowMs?: number }) {
  const expiring = getExpiringOffers(offers, nowMs)
  if (expiring.length === 0) return null

  return (
    <Alert className='border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20'>
      <ClockAlert className='size-4 text-amber-700 dark:text-amber-400' />
      <AlertTitle className='text-amber-900 dark:text-amber-200'>
        {expiring.length} penawaran akan berakhir dalam &lt; 12 jam
      </AlertTitle>
      <AlertDescription className='mt-2 space-y-2 text-amber-900/90 dark:text-amber-200/90'>
        <p className='text-sm'>
          Pertimbangkan menurunkan harga dinamis atau menyesuaikan stok agar tidak terbuang.
        </p>
        <div className='flex flex-wrap gap-2'>
          {expiring.slice(0, 3).map((offer) => (
            <Button
              key={offer.id}
              size='sm'
              variant='outline'
              render={<Link href={`/dashboard/penawaran/${offer.id}`} />}
            >
              {offer.commodityName} ({formatWeightKg(offer.availableStockKg)})
            </Button>
          ))}
        </div>
      </AlertDescription>
    </Alert>
  )
}
