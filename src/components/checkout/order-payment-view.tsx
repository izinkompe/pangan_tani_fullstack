'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, RefreshCw, XCircle } from 'lucide-react'
import { formatWeightKg } from '@/components/home/offer-card-helpers'
import { OrderDetailView } from '@/components/order-detail/order-detail-view'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useCancelOrder, useOrderDetail } from '@/hooks/api/use-orders'
import { usePaymentDetail, useSyncPaymentStatus } from '@/hooks/api/use-payments'
import { formatOrderStatusLabel, getPaymentCountdownState } from '@/lib/data/checkout-helpers'
import { formatPickupSlotLabel } from '@/lib/data/offer-detail-helpers'
import { CheckoutHeader } from './checkout-header'
import { CheckoutProgress } from './checkout-progress'
import { CheckoutSkeleton } from './checkout-skeleton'
import { CheckoutSummarySidebar } from './checkout-summary-sidebar'
import { MidtransPaymentTrigger } from './midtrans-payment-trigger'
import { PaymentCountdown } from './payment-countdown'
import { PaymentReceipt } from './payment-receipt'
import { PaymentRecoveryCard } from './payment-recovery-card'
import { PaymentStatusCard } from './payment-status-card'

interface OrderPaymentViewProps {
  orderId: string
}

export function OrderPaymentView({ orderId }: OrderPaymentViewProps) {
  const router = useRouter()
  const { data: order, isPending, isError, refetch } = useOrderDetail(orderId)
  const { data: paymentDetail, refetch: refetchPayment } = usePaymentDetail(orderId)
  const syncPaymentMutation = useSyncPaymentStatus(orderId)
  const cancelOrderMutation = useCancelOrder()

  const [nowMs, setNowMs] = useState<number>(() => Date.now())
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (order && order.status !== 'pending_payment') {
      router.replace(`/pesanan/${orderId}`)
    }
  }, [order, orderId, router])

  function handleRefreshStatus() {
    syncPaymentMutation.mutate(undefined, {
      onSuccess: () => {
        void refetch()
        void refetchPayment()
      },
    })
  }

  async function handleCancelOrder() {
    await cancelOrderMutation.mutateAsync(orderId)
    setCancelDialogOpen(false)
    router.push(`/pesanan/${orderId}`)
  }

  if (isPending) {
    return (
      <>
        <CheckoutHeader backHref='/pasar' backLabel='Kembali ke pasar' />
        <CheckoutSkeleton />
      </>
    )
  }

  if (isError || !order) {
    return (
      <>
        <CheckoutHeader backHref='/pasar' backLabel='Kembali ke pasar' />
        <div className='mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8'>
          <Alert>
            <AlertCircle aria-hidden='true' />
            <AlertTitle>Pesanan tidak ditemukan</AlertTitle>
            <AlertDescription className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
              <span>Pesanan ini tidak tersedia atau telah dihapus dari sesi lokal.</span>
              <div className='flex flex-wrap gap-2'>
                <Button type='button' variant='outline' size='sm' onClick={() => refetch()}>
                  <RefreshCw data-icon='inline-start' aria-hidden='true' />
                  Muat ulang
                </Button>
                <Button size='sm' nativeButton={false} render={<Link href='/pasar' />}>
                  Kembali ke katalog
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      </>
    )
  }

  if (order.status !== 'pending_payment') {
    return <OrderDetailView orderId={order.id} />
  }

  const countdown = getPaymentCountdownState(order.paymentDeadline, nowMs)
  const isExpiredUnpaid = countdown.isExpired
  const attemptStatus = paymentDetail?.attemptStatus ?? null
  const isPaid = attemptStatus === 'paid'
  const statusLabel = formatOrderStatusLabel(order.status, order.rejectionReason)
  const statusVariant =
    isExpiredUnpaid || attemptStatus === 'failed' || attemptStatus === 'anomaly'
      ? 'destructive'
      : 'secondary'

  const backHref = `/pasar/penawaran/${order.offerId}`

  return (
    <>
      <CheckoutHeader backHref={backHref} backLabel='Detail penawaran' />

      <div className='mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
        <div className='flex flex-col gap-3'>
          <h1 className='type-h1 text-foreground'>Pembayaran pesanan</h1>
          <CheckoutProgress currentStep={2} />
        </div>

        <div className='offer-sticky-parent grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]'>
          <div className='flex flex-col gap-6'>
            <PaymentCountdown
              paymentDeadline={order.paymentDeadline}
              onExpired={handleRefreshStatus}
            />

            {isExpiredUnpaid && !isPaid && (
              <Alert variant='destructive'>
                <XCircle aria-hidden='true' />
                <AlertTitle>Tenggat pembayaran berakhir</AlertTitle>
                <AlertDescription className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                  <span>
                    Waktu pembayaran telah habis sehingga reservasi stok dilepas kembali ke
                    penawaran.
                  </span>
                  <div className='flex flex-wrap gap-2'>
                    <Button
                      size='sm'
                      variant='outline'
                      nativeButton={false}
                      render={<Link href={`/pesanan/${order.id}`} />}
                    >
                      Lihat detail pesanan
                    </Button>
                    <Button size='sm' nativeButton={false} render={<Link href='/pasar' />}>
                      Cari penawaran lain
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            <PaymentStatusCard
              orderId={order.id}
              attemptStatus={attemptStatus}
              providerOrderId={paymentDetail?.providerOrderId}
              method={paymentDetail?.method}
              isSyncing={syncPaymentMutation.isPending}
              isExpired={isExpiredUnpaid}
              anomalyReason={paymentDetail?.anomalyReason}
              onSyncStatus={handleRefreshStatus}
            />

            {isPaid ? (
              <PaymentReceipt
                orderId={order.id}
                amount={order.totalPrice}
                providerOrderId={paymentDetail?.providerOrderId}
                providerTransactionId={paymentDetail?.providerTransactionId}
                method={paymentDetail?.method}
                paidAt={paymentDetail?.paidAt}
              />
            ) : !isExpiredUnpaid ? (
              <>
                <MidtransPaymentTrigger
                  orderId={order.id}
                  amount={order.totalPrice}
                  attemptStatus={attemptStatus}
                  existingSnapToken={paymentDetail?.snapToken}
                  existingRedirectUrl={paymentDetail?.snapRedirectUrl}
                  disabled={
                    isExpiredUnpaid ||
                    cancelOrderMutation.isPending ||
                    cancelOrderMutation.isSuccess
                  }
                  onAfterSnapCallback={handleRefreshStatus}
                />

                {attemptStatus === 'pending' &&
                  paymentDetail?.providerOrderId &&
                  !cancelOrderMutation.isPending &&
                  !cancelOrderMutation.isSuccess && (
                    <PaymentRecoveryCard
                      providerOrderId={paymentDetail.providerOrderId}
                      isSyncing={syncPaymentMutation.isPending}
                      canResume={Boolean(paymentDetail.snapToken)}
                      onResume={() => {
                        if (
                          typeof window !== 'undefined' &&
                          window.snap &&
                          paymentDetail.snapToken &&
                          !paymentDetail.snapToken.startsWith('sim-snap-')
                        ) {
                          window.snap.pay(paymentDetail.snapToken, {
                            onSuccess: handleRefreshStatus,
                            onPending: handleRefreshStatus,
                            onError: handleRefreshStatus,
                            onClose: handleRefreshStatus,
                          })
                        } else {
                          handleRefreshStatus()
                        }
                      }}
                      onSync={handleRefreshStatus}
                    />
                  )}

                <div className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4'>
                  <p className='text-sm text-muted-foreground'>
                    Ingin mengubah berat atau membatalkan reservasi ini sebelum membayar?
                  </p>

                  <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                    <AlertDialogTrigger
                      render={
                        <Button
                          type='button'
                          variant='destructive'
                          size='sm'
                          disabled={cancelOrderMutation.isPending}
                        />
                      }
                    >
                      Batalkan pesanan
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Batalkan reservasi pesanan?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Stok sebesar {formatWeightKg(order.quantityKg)} akan dilepas kembali ke
                          penawaran petani dan sesi pembayaran aktif akan dibatalkan.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Tetap lanjut bayar</AlertDialogCancel>
                        <AlertDialogAction
                          variant='destructive'
                          disabled={cancelOrderMutation.isPending}
                          onClick={handleCancelOrder}
                        >
                          {cancelOrderMutation.isPending && <Spinner data-icon='inline-start' />}
                          <span>Ya, batalkan pesanan</span>
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </>
            ) : null}
          </div>

          <aside aria-label='Ringkasan pesanan' className='lg:sticky lg:top-24 lg:self-start'>
            <CheckoutSummarySidebar
              commodityName={order.commodityName}
              farmerName={order.farmerName || 'Petani mitra PanganTani'}
              photoUrl={order.commodityPhotoUrl}
              quantityKg={order.quantityKg}
              pricePerKg={order.pricePerKg}
              totalPrice={order.totalPrice}
              pickupAreaLabel={order.pickupLocation.address}
              pickupFullAddress={order.pickupLocation.address}
              pickupNotes={order.pickupLocation.notes}
              scheduleLabel={formatPickupSlotLabel(order.scheduleSlot)}
              orderId={order.id}
              statusLabel={statusLabel}
              statusVariant={statusVariant}
            />
          </aside>
        </div>
      </div>
    </>
  )
}
