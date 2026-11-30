'use client'

import { useState } from 'react'
import { AlertCircle, AlertTriangle, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { useAdminPaymentDetail, useReconcileAdminPayment } from '@/hooks/api/use-admin'
import type { AdminPaymentItem, PaymentAttemptStatus } from '@/types/api/admin'

interface ReconciliationDrawerProps {
  payment: AdminPaymentItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const STATUS_LABELS: Record<PaymentAttemptStatus, string> = {
  unpaid: 'Belum Bayar',
  pending: 'Menunggu Pembayaran',
  paid: 'Terbayar Sah',
  failed: 'Gagal / Ditolak',
  expired: 'Kedaluwarsa',
  refunded: 'Dikembalikan',
  anomaly: 'Anomali Status',
}

export function ReconciliationDrawer({ payment, open, onOpenChange }: ReconciliationDrawerProps) {
  const { data: detail, isLoading, isError } = useAdminPaymentDetail(payment?.id ?? null, open)
  const reconcile = useReconcileAdminPayment()
  const [showConfirm, setShowConfirm] = useState(false)

  const activeItem = detail ?? payment

  async function handleReconcile() {
    if (!activeItem) return
    try {
      const result = await reconcile.mutateAsync(activeItem.id)
      if (result.matched) {
        toast.success('Rekonsiliasi Berhasil', result.note)
      } else {
        toast.error('Perbedaan Status Gateway', result.note)
      }
      setShowConfirm(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungi server gateway.'
      toast.error('Gagal Rekonsiliasi', message)
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side='right' className='w-full sm:max-w-xl'>
          <SheetHeader>
            <div className='flex flex-wrap items-center gap-2'>
              <SheetTitle>Rekonsiliasi Pembayaran</SheetTitle>
              {activeItem && (
                <Badge variant={activeItem.status === 'paid' ? 'default' : 'secondary'}>
                  {STATUS_LABELS[activeItem.status]}
                </Badge>
              )}
            </div>
            <SheetDescription>
              Bandingkan status server internal dengan catatan resmi gateway Midtrans.
            </SheetDescription>
          </SheetHeader>

          {activeItem && (
            <div className='flex flex-col gap-5 p-4'>
              <Alert>
                <AlertDescription className='text-meta'>
                  Sistem beroperasi tanpa manipulasi manual status paid. Pembaruan hanya dilakukan
                  berdasarkan sinkronisasi resmi dengan server provider.
                </AlertDescription>
              </Alert>

              <div className='grid grid-cols-1 gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-2'>
                <div>
                  <p className='text-muted-foreground'>Komoditas Panen</p>
                  <p className='font-medium text-foreground'>{activeItem.commodityName}</p>
                </div>
                <div>
                  <p className='text-muted-foreground'>Toko Penjual</p>
                  <p className='font-medium text-foreground'>{activeItem.storeName}</p>
                </div>
                <div>
                  <p className='text-muted-foreground'>Pembeli</p>
                  <p className='font-medium text-foreground'>{activeItem.buyerName}</p>
                </div>
                <div>
                  <p className='text-muted-foreground'>Total Pembayaran</p>
                  <p className='font-mono font-medium text-foreground'>
                    Rp {activeItem.amount.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <Card size='sm'>
                  <CardHeader className='pb-1'>
                    <CardDescription>Status Internal</CardDescription>
                    <CardTitle className='text-base font-semibold'>
                      {STATUS_LABELS[activeItem.status]}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className='text-meta text-muted-foreground'>
                    Metode: {activeItem.method || 'Snap Gateway'}
                  </CardContent>
                </Card>

                <Card size='sm'>
                  <CardHeader className='pb-1'>
                    <CardDescription>Status Provider Midtrans</CardDescription>
                    <CardTitle className='text-base font-semibold'>
                      {activeItem.providerStatus || 'Belum tersinkron'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className='text-meta text-muted-foreground'>
                    Pemeriksaan: {activeItem.lastSyncedAt ? 'Tersinkron' : 'Perlu sinkronisasi'}
                  </CardContent>
                </Card>
              </div>

              {activeItem.isAnomaly && (
                <Alert variant='destructive'>
                  <AlertTriangle />
                  <AlertDescription>
                    {activeItem.anomalyReason ||
                      'Terdeteksi selisih atau anomali status antara sistem dan provider.'}
                  </AlertDescription>
                </Alert>
              )}

              <Separator />

              <div className='flex flex-col gap-3'>
                <h3 className='text-sm font-semibold text-foreground'>Riwayat Aktivitas Gateway</h3>
                {isLoading ? (
                  <Skeleton className='h-24 w-full' />
                ) : isError ? (
                  <Alert variant='destructive'>
                    <AlertCircle />
                    <AlertDescription>Gagal memuat riwayat event pembayaran.</AlertDescription>
                  </Alert>
                ) : detail?.events && detail.events.length > 0 ? (
                  <div className='flex flex-col gap-2'>
                    {detail.events.map((evt) => (
                      <div
                        key={evt.id}
                        className='flex flex-col gap-0.5 rounded-lg border border-border p-2.5'
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <span className='font-medium text-foreground'>{evt.eventType}</span>
                          <span className='font-mono text-meta text-muted-foreground tabular-nums'>
                            {new Date(evt.createdAt).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <span className='text-meta text-muted-foreground'>
                          Status tercatat: {evt.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className='text-meta text-muted-foreground'>
                    Belum ada rekaman webhook atau rekonsiliasi tersimpan.
                  </p>
                )}
              </div>
            </div>
          )}

          <SheetFooter className='border-t border-border bg-popover sm:flex-row sm:justify-between'>
            <Button
              variant='outline'
              className='min-h-11 w-full sm:w-auto'
              onClick={() => onOpenChange(false)}
            >
              Tutup
            </Button>
            <Button
              className='min-h-11 w-full sm:w-auto'
              disabled={reconcile.isPending}
              onClick={() => setShowConfirm(true)}
            >
              {reconcile.isPending ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <RefreshCw data-icon='inline-start' />
              )}
              Sinkronkan dengan Midtrans
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Jalankan rekonsiliasi gateway?</AlertDialogTitle>
            <AlertDialogDescription>
              Sistem akan memanggil API resmi Midtrans untuk memverifikasi status transaksi
              pembayaran pesanan {activeItem?.commodityName ?? ''} oleh{' '}
              {activeItem?.buyerName ?? ''}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={reconcile.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction disabled={reconcile.isPending} onClick={handleReconcile}>
              {reconcile.isPending && <Spinner data-icon='inline-start' />}
              Lanjutkan Sinkronisasi
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
