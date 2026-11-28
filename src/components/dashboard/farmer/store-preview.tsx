'use client'

import Image from 'next/image'
import { BadgeCheck, MapPin } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { getCommodityCategoryLabel } from '@/lib/data/farmer-store-helpers'
import { getInitials, isSafeAvatarUrl } from '@/lib/data/profile-helpers'
import type { CommodityCategory } from '@/types/api/auth'

export interface StorePreviewProps {
  storeName: string
  description: string
  publicPickupNotes: string
  primaryCommodities: CommodityCategory[]
  logoImage?: string | null
  coverImage?: string | null
  publicAreaName?: string
  isVerifiedFarmer?: boolean
}

export function StorePreview({
  storeName,
  description,
  publicPickupNotes,
  primaryCommodities,
  logoImage,
  coverImage,
  publicAreaName,
  isVerifiedFarmer,
}: StorePreviewProps) {
  const safeLogo = isSafeAvatarUrl(logoImage)
  const safeCover = isSafeAvatarUrl(coverImage)
  const displayName = storeName.trim() || 'Nama toko Anda'

  return (
    <Card className='@container/card min-w-0'>
      <CardHeader>
        <CardTitle>Pratinjau toko publik</CardTitle>
        <CardDescription>
          Tampilan ringkas yang dilihat pembeli sebelum membuat pesanan.
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        {safeCover && (
          <div className='relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted'>
            <Image
              src={safeCover}
              alt={`Sampul ${displayName}`}
              fill
              unoptimized
              sizes='(max-width: 1024px) 100vw, 400px'
              className='object-cover'
            />
          </div>
        )}

        <div className='flex min-w-0 items-start gap-3'>
          <Avatar className='size-14 shrink-0'>
            {safeLogo && <AvatarImage src={safeLogo} alt={displayName} />}
            <AvatarFallback className='bg-primary/10 font-semibold text-primary'>
              {getInitials(displayName)}
            </AvatarFallback>
          </Avatar>

          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <h3 className='type-card-title text-foreground'>{displayName}</h3>
              {isVerifiedFarmer && (
                <Badge variant='secondary'>
                  <BadgeCheck className='icon-xs text-primary' aria-hidden='true' />
                  <span>Terverifikasi</span>
                </Badge>
              )}
            </div>
            <p className='inline-flex items-center gap-1.5 text-meta text-muted-foreground'>
              <MapPin className='icon-sm shrink-0 text-primary' aria-hidden='true' />
              <span>{publicAreaName || 'Wilayah kebun aktif'}</span>
            </p>
          </div>
        </div>

        <p className='text-sm text-foreground text-pretty'>
          {description.trim() || 'Deskripsi singkat usaha tani Anda akan tampil di sini.'}
        </p>

        {publicPickupNotes.trim() && (
          <p className='text-meta text-muted-foreground text-pretty'>
            Catatan ambil: {publicPickupNotes.trim()}
          </p>
        )}

        {primaryCommodities.length > 0 && (
          <div className='flex flex-wrap gap-1.5'>
            {primaryCommodities.map((slug) => (
              <Badge key={slug} variant='outline'>
                {getCommodityCategoryLabel(slug)}
              </Badge>
            ))}
          </div>
        )}

        <Separator />
        <p className='text-meta text-muted-foreground text-pretty'>
          Hanya nama wilayah umum yang tampil di halaman publik. Alamat lengkap dan titik koordinat
          kebun tetap privat hingga pesanan dibuat.
        </p>
      </CardContent>
    </Card>
  )
}
