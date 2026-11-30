'use client'

import {
  formatPlainRupiah,
  formatPricePerKg,
  formatWeightKg,
} from '@/components/home/offer-card-helpers'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Spinner } from '@/components/ui/spinner'

interface PriceChangeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  oldPricePerKg: number
  newPricePerKg: number
  quantityKg: number
  isPending: boolean
  onConfirm: () => void
}

export function PriceChangeDialog({
  open,
  onOpenChange,
  oldPricePerKg,
  newPricePerKg,
  quantityKg,
  isPending,
  onConfirm,
}: PriceChangeDialogProps) {
  const oldTotal = Math.round(oldPricePerKg * quantityKg)
  const newTotal = Math.round(newPricePerKg * quantityKg)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Harga penawaran diperbarui</AlertDialogTitle>
          <AlertDialogDescription>
            Harga dinamis penawaran berubah saat Anda mengonfirmasi pesanan. Periksa rincian terbaru
            sebelum membuat reservasi.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <dl className='flex flex-col gap-2.5 rounded-lg border border-border bg-muted/30 p-3.5 text-sm'>
          <div className='flex items-baseline justify-between gap-2'>
            <dt className='text-muted-foreground'>Berat pesanan</dt>
            <dd className='font-medium text-foreground tabular-nums'>
              {formatWeightKg(quantityKg)}
            </dd>
          </div>
          <div className='flex items-baseline justify-between gap-2'>
            <dt className='text-muted-foreground'>Harga sebelumnya</dt>
            <dd className='text-muted-foreground line-through tabular-nums'>
              {formatPricePerKg(oldPricePerKg)}
            </dd>
          </div>
          <div className='flex items-baseline justify-between gap-2'>
            <dt className='text-muted-foreground'>Harga terbaru</dt>
            <dd className='font-semibold text-foreground tabular-nums'>
              {formatPricePerKg(newPricePerKg)}
            </dd>
          </div>
          <div className='flex items-baseline justify-between gap-2 border-t border-border pt-2'>
            <dt className='font-medium text-foreground'>Total baru</dt>
            <dd className='flex items-baseline gap-2'>
              <span className='text-xs text-muted-foreground line-through tabular-nums'>
                {formatPlainRupiah(oldTotal)}
              </span>
              <span className='text-base font-bold text-primary tabular-nums'>
                {formatPlainRupiah(newTotal)}
              </span>
            </dd>
          </div>
        </dl>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Tinjau ulang</AlertDialogCancel>
          <AlertDialogAction disabled={isPending} onClick={onConfirm}>
            {isPending && <Spinner data-icon='inline-start' />}
            <span>Setujui harga baru & lanjut</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
