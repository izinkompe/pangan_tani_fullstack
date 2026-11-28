import { ReceiptText } from 'lucide-react'
import { formatPlainRupiah } from '@/components/home/offer-card-helpers'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTimeId } from '@/lib/data/offer-detail-helpers'

interface PaymentReceiptProps {
  orderId: string
  amount: number
  providerOrderId?: string | null
  providerTransactionId?: string | null
  method?: string | null
  paidAt?: string | null
}

export function PaymentReceipt({
  orderId,
  amount,
  providerOrderId,
  providerTransactionId,
  method,
  paidAt,
}: PaymentReceiptProps) {
  return (
    <Card>
      <CardHeader className='flex flex-row flex-wrap items-start justify-between gap-2'>
        <div className='flex flex-col gap-1'>
          <CardTitle className='flex items-center gap-2'>
            <ReceiptText className='size-4 text-primary' aria-hidden='true' />
            <span>Nota pembayaran</span>
          </CardTitle>
          <CardDescription>
            Bukti transaksi gateway pembayaran (terpisah dari tanda terima panen selesai).
          </CardDescription>
        </div>
        <Badge variant='default'>Terbayar</Badge>
      </CardHeader>

      <CardContent>
        <dl className='flex flex-col gap-2.5 rounded-lg border border-border bg-muted/30 p-4 text-sm'>
          <div className='flex flex-wrap items-baseline justify-between gap-2'>
            <dt className='text-muted-foreground'>No. pesanan</dt>
            <dd className='font-mono font-medium text-foreground'>
              #{orderId.slice(0, 8).toUpperCase()}
            </dd>
          </div>
          {providerOrderId && (
            <div className='flex flex-wrap items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>Referensi Midtrans</dt>
              <dd className='font-mono text-xs font-medium text-foreground'>{providerOrderId}</dd>
            </div>
          )}
          {providerTransactionId && (
            <div className='flex flex-wrap items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>ID transaksi</dt>
              <dd className='font-mono text-xs text-foreground'>{providerTransactionId}</dd>
            </div>
          )}
          <div className='flex flex-wrap items-baseline justify-between gap-2'>
            <dt className='text-muted-foreground'>Metode pembayaran</dt>
            <dd className='font-medium text-foreground uppercase'>
              {method ? method.replace(/_/g, ' ') : 'Midtrans Snap'}
            </dd>
          </div>
          {paidAt && (
            <div className='flex flex-wrap items-baseline justify-between gap-2'>
              <dt className='text-muted-foreground'>Waktu terkonfirmasi</dt>
              <dd className='font-medium text-foreground tabular-nums'>
                {formatDateTimeId(paidAt)}
              </dd>
            </div>
          )}
          <div className='flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-2.5'>
            <dt className='font-medium text-foreground'>Nominal dibayar</dt>
            <dd className='text-base font-bold text-primary tabular-nums'>
              {formatPlainRupiah(amount)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}
