import Link from 'next/link'
import { ArrowRight, Sprout } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { matchesOfferCategory, type BuyerCategorySlug } from '@/lib/data/categories'
import { getRemainingNeedKg, isActiveNeed } from '@/lib/data/needs-board-helpers'
import { formatDate, formatWeightKg } from '@/lib/format'
import type { CommodityCategory } from '@/types/api/auth'
import type { NeedRequest } from '@/types/api/needs-board'
import type { Offer } from '@/types/api/offers'

export function getMatchedNeeds(
  needs: NeedRequest[],
  offers: Offer[],
  storeCommodities: readonly CommodityCategory[]
): NeedRequest[] {
  const activeOffers = offers.filter(
    (offer) => offer.status === 'active' && offer.availableStockKg > 0
  )
  return needs
    .filter((need) => {
      if (!isActiveNeed(need)) return false
      if (getRemainingNeedKg(need) <= 0) return false
      const matchesOffer = activeOffers.some(
        (offer) =>
          matchesOfferCategory(need.category, offer.category as BuyerCategorySlug) ||
          offer.commodityName.toLowerCase().includes(need.commodityName.toLowerCase()) ||
          need.commodityName.toLowerCase().includes(offer.commodityName.toLowerCase())
      )
      const matchesStore = storeCommodities.some(
        (slug) => slug !== 'lainnya' && matchesOfferCategory(need.category, slug)
      )
      return matchesOffer || matchesStore
    })
    .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime())
}

export function MatchedNeeds({
  needs,
  offers,
  storeCommodities,
  isLoading,
}: {
  needs: NeedRequest[]
  offers: Offer[]
  storeCommodities: readonly CommodityCategory[]
  isLoading?: boolean
}) {
  if (isLoading) {
    return <Skeleton className='h-40 w-full' />
  }

  const matched = getMatchedNeeds(needs, offers, storeCommodities).slice(0, 4)

  return (
    <Card>
      <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-2'>
        <div>
          <CardTitle className='flex items-center gap-2'>
            <Sprout className='icon-sm text-primary' aria-hidden='true' />
            <span>Permintaan Pembeli yang Cocok</span>
          </CardTitle>
          <CardDescription>
            Kebutuhan aktif yang selaras dengan komoditas toko atau penawaran aktif Anda.
          </CardDescription>
        </div>
        <Button
          size='sm'
          variant='outline'
          nativeButton={false}
          render={<Link href='/dashboard/papan-kebutuhan' />}
        >
          <span>Semua kebutuhan</span>
          <ArrowRight data-icon='inline-end' aria-hidden='true' />
        </Button>
      </CardHeader>
      <CardContent>
        {matched.length === 0 ? (
          <Empty className='border border-dashed'>
            <EmptyHeader>
              <EmptyTitle>Belum ada permintaan cocok</EmptyTitle>
              <EmptyDescription>
                Belum ada permintaan terbuka yang cocok dengan komoditas Anda saat ini.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            {matched.map((need) => (
              <Card key={need.id} size='sm'>
                <CardContent className='flex items-center justify-between gap-3'>
                  <div className='flex min-w-0 flex-col gap-0.5'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='truncate font-medium'>{need.commodityName}</span>
                      <Badge variant='outline'>{formatWeightKg(getRemainingNeedKg(need))}</Badge>
                    </div>
                    <p className='truncate text-sm text-muted-foreground'>
                      {need.targetArea} · Butuh {formatDate(need.targetDate)}
                    </p>
                  </div>
                  <Button
                    size='sm'
                    variant='outline'
                    nativeButton={false}
                    render={
                      <Link
                        href={`/dashboard/papan-kebutuhan?request=${encodeURIComponent(need.id)}`}
                      />
                    }
                  >
                    Tanggapi
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
