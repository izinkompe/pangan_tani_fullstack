'use client'

import Link from 'next/link'
import { CheckCircle2, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatPlainRupiah, formatWeightKg } from '@/components/home/offer-card-helpers'
import { formatDateTimeId, formatPickupSlotLabel } from '@/lib/data/offer-detail-helpers'
import type { Order } from '@/types/api/orders'

export interface OfferOrderSuccessDialogProps {
  order: Order | null
  onOpenChange: (open: boolean) => void
}

export function OfferOrderSuccessDialog({ order, onOpenChange }: OfferOrderSuccessDialogProps) {
  return (
    <Dialog open={Boolean(order)} onOpenChange={onOpenChange}>
      <DialogContent className='gap-5 p-6 sm:max-w-lg'>
        <DialogHeader className='gap-1.5 pr-10'>
          <div className='flex items-center gap-2 text-primary'>
            <CheckCircle2 className='size-5 shrink-0' aria-hidden='true' />
            <DialogTitle>Reservasi stok dibuat</DialogTitle>
          </div>
          <DialogDescription>
            Stok sudah dikunci untuk pesanan Anda. Lanjutkan transfer manual sebelum tenggat bayar
            berakhir.
          </DialogDescription>
        </DialogHeader>

        {order && (
          <dl className='grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm'>
            <div className='flex items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>No. pesanan</dt>
              <dd className='font-mono font-medium text-foreground'>
                #{order.id.slice(0, 8).toUpperCase()}
              </dd>
            </div>
            <div className='flex items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>Komoditas</dt>
              <dd className='text-right font-medium text-foreground'>
                {order.commodityName} ({formatWeightKg(order.quantityKg)})
              </dd>
            </div>
            <div className='flex items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>Total tagihan</dt>
              <dd className='text-base font-bold text-primary tabular-nums'>
                {formatPlainRupiah(order.totalPrice)}
              </dd>
            </div>
            <div className='flex items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>Tenggat bayar</dt>
              <dd className='font-medium text-destructive tabular-nums'>
                {formatDateTimeId(order.paymentDeadline)}
              </dd>
            </div>
            <div className='flex items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>Jadwal ambil</dt>
              <dd className='text-right font-medium text-foreground tabular-nums'>
                {formatPickupSlotLabel(order.scheduleSlot)}
              </dd>
            </div>
            <div className='flex flex-col gap-1 pt-1'>
              <dt className='flex items-center gap-1.5 text-muted-foreground'>
                <MapPin className='size-4 text-primary' aria-hidden='true' />
                <span>Alamat lengkap pengambilan</span>
              </dt>
              <dd className='font-medium text-foreground'>{order.pickupLocation.address}</dd>
            </div>
          </dl>
        )}

        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          <Button
            nativeButton={false}
            render={<Link href={order ? `/pesanan/${order.id}/bayar` : '/pasar'} />}
          >
            {order ? 'Lanjut ke pembayaran' : 'Kembali ke katalog'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
