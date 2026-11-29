'use client'

import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Store,
  User,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminOrderDetail } from '@/hooks/api/use-admin'
import type { AdminOrderItem } from '@/types/api/admin'
import type { OrderStatus } from '@/types/api/orders'

interface TransactionTimelineProps {
  order: AdminOrderItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending_payment: { label: 'Menunggu Pembayaran', variant: 'secondary' },
  payment_submitted: { label: 'Bukti Terkirim', variant: 'secondary' },
  processing: { label: 'Diproses Petani', variant: 'default' },
  ready_for_pickup: { label: 'Siap Diambil', variant: 'default' },
  completed: { label: 'Selesai', variant: 'default' },
  cancelled: { label: 'Dibatalkan', variant: 'destructive' },
  disputed: { label: 'Dalam Sengketa', variant: 'destructive' },
}

export function TransactionTimeline({ order, open, onOpenChange }: TransactionTimelineProps) {
  const { data: detail, isLoading, isError } = useAdminOrderDetail(order?.id ?? null, open)

  const active = detail ?? order

  if (!active) return null

  const statusMeta = ORDER_STATUS_LABELS[active.status]
  const formattedTotalPrice = `Rp ${active.totalPrice.toLocaleString('id-ID')}`
  const formattedPricePerKg = `Rp ${active.pricePerKg.toLocaleString('id-ID')}/kg`

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-full sm:max-w-xl'>
        <SheetHeader>
          <div className='flex flex-wrap items-center gap-2'>
            <SheetTitle>Audit Detail Pesanan</SheetTitle>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            {active.hasDispute && <Badge variant='destructive'>Sengketa</Badge>}
            {active.hasAnomaly && <Badge variant='destructive'>Anomali Gateway</Badge>}
          </div>
          <SheetDescription>
            Riwayat komprehensif alur transaksi, jadwal, pembayaran, dan penyelesaian.
          </SheetDescription>
        </SheetHeader>

        <div className='flex flex-col gap-5 p-4'>
          <div className='grid grid-cols-1 gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-2'>
            <div className='flex items-start gap-2'>
              <PackageCheck className='mt-0.5 text-muted-foreground' />
              <div>
                <p className='text-muted-foreground'>Komoditas</p>
                <p className='font-medium text-foreground'>{active.commodityName}</p>
                <p className='font-mono text-meta text-muted-foreground'>
                  {active.quantityKg} kg @ {formattedPricePerKg}
                </p>
              </div>
            </div>

            <div className='flex items-start gap-2'>
              <Store className='mt-0.5 text-muted-foreground' />
              <div>
                <p className='text-muted-foreground'>Toko & Petani</p>
                <p className='font-medium text-foreground'>{active.storeName}</p>
                <p className='text-meta text-muted-foreground'>{active.farmerName}</p>
              </div>
            </div>

            <div className='flex items-start gap-2'>
              <User className='mt-0.5 text-muted-foreground' />
              <div>
                <p className='text-muted-foreground'>Pembeli</p>
                <p className='font-medium text-foreground'>{active.buyerName}</p>
              </div>
            </div>

            <div>
              <p className='text-muted-foreground'>Total Pembayaran</p>
              <p className='font-mono text-base font-semibold text-foreground'>
                {formattedTotalPrice}
              </p>
              {active.confirmedWeightKg && (
                <p className='font-mono text-meta text-muted-foreground'>
                  Bobot terkonfirmasi: {active.confirmedWeightKg} kg
                </p>
              )}
            </div>
          </div>

          <Card size='sm'>
            <CardHeader className='pb-2'>
              <div className='flex items-center gap-2'>
                <Calendar className='text-primary' />
                <CardTitle className='text-base font-semibold'>Jadwal Pengambilan</CardTitle>
              </div>
              <CardDescription>
                Tanggal: {active.scheduleDate} · Jam: {active.scheduleSlot}
              </CardDescription>
            </CardHeader>
            {active.proposedScheduleSlot && (
              <CardContent className='pt-0'>
                <Alert className='text-meta'>
                  <AlertDescription>
                    Petani mengajukan perubahan jadwal: {active.proposedScheduleSlot} (Status:{' '}
                    {active.scheduleProposalStatus})
                  </AlertDescription>
                </Alert>
              </CardContent>
            )}
          </Card>

          {detail?.pickupAddressSnapshot && (
            <div className='flex items-start gap-2 rounded-lg border border-border p-3 text-sm'>
              <MapPin className='mt-0.5 text-muted-foreground' />
              <div className='flex flex-col gap-0.5'>
                <p className='font-medium text-foreground'>Lokasi Titik Pengambilan</p>
                <p className='text-meta text-muted-foreground'>{detail.pickupAddressSnapshot}</p>
              </div>
            </div>
          )}

          {active.hasDispute && (
            <Alert variant='destructive'>
              <AlertTriangle />
              <AlertDescription>
                Pesanan ini memiliki pengaduan aktif atau status sengketa terbuka yang memerlukan
                investigasi.
              </AlertDescription>
            </Alert>
          )}

          <Separator />

          <div className='flex flex-col gap-3'>
            <h3 className='text-sm font-semibold text-foreground'>
              Alur Waktu Transaksi (Timeline)
            </h3>

            {isLoading ? (
              <Skeleton className='h-36 w-full' />
            ) : isError ? (
              <Alert variant='destructive'>
                <AlertDescription>Gagal memuat rincian timeline pesanan.</AlertDescription>
              </Alert>
            ) : (
              <div className='flex flex-col gap-3'>
                {detail?.timeline.map((step, idx) => (
                  <div key={step.id} className='relative flex items-start gap-3 pl-2'>
                    <div className='mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground'>
                      {step.status === 'completed' ? (
                        <CheckCircle2 className='text-primary' />
                      ) : step.status === 'current' ? (
                        <Clock className='text-foreground' />
                      ) : (
                        <span className='font-mono text-meta'>{idx + 1}</span>
                      )}
                    </div>
                    <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
                      <div className='flex items-center justify-between gap-2'>
                        <span className='font-medium text-foreground'>{step.title}</span>
                        <span className='font-mono text-meta text-muted-foreground tabular-nums'>
                          {new Date(step.timestamp).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className='text-meta text-muted-foreground'>{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {detail?.complaints && detail.complaints.length > 0 && (
            <div className='flex flex-col gap-2'>
              <h3 className='text-sm font-semibold text-foreground'>Daftar Pengaduan</h3>
              {detail.complaints.map((c) => (
                <div
                  key={c.id}
                  className='flex flex-col gap-1 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='font-medium text-destructive'>Tipe: {c.type}</span>
                    <Badge variant='outline'>{c.status}</Badge>
                  </div>
                  <p className='text-meta text-foreground'>{c.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <SheetFooter className='border-t border-border bg-popover'>
          <Button variant='outline' className='min-h-11 w-full' onClick={() => onOpenChange(false)}>
            Tutup Pratinjau
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
