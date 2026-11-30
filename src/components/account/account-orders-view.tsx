'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { CalendarClock, MapPin, PackageOpen, Search, Sprout } from 'lucide-react'
import {
  buildOfferDetailHref,
  formatNextPickupSlot,
  formatPlainRupiah,
  formatWeightKg,
} from '@/components/home/offer-card-helpers'
import { isSafeOfferPhotoUrl } from '@/lib/data/offer-detail-helpers'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentUser } from '@/hooks/api/use-auth'
import { useOffers } from '@/hooks/api/use-offers'
import { AccountRecentlyViewed } from './account-recently-viewed'
import { useOrders } from '@/hooks/api/use-orders'
import { formatOrderStatusLabel } from '@/lib/data/checkout-helpers'
import {
  filterAccountOrders,
  formatShortDateId,
  type AccountOrdersTab,
} from '@/lib/data/profile-helpers'
import type { Order, OrderStatus } from '@/types/api/orders'

const ACTIVE_STATUS_OPTIONS: ReadonlyArray<{ value: OrderStatus | 'all'; label: string }> = [
  { value: 'all', label: 'Semua status' },
  { value: 'pending_payment', label: 'Menunggu pembayaran' },
  { value: 'payment_submitted', label: 'Menunggu verifikasi' },
  { value: 'processing', label: 'Pembayaran disetujui' },
  { value: 'ready_for_pickup', label: 'Siap diambil' },
  { value: 'disputed', label: 'Dalam peninjauan' },
]

const HISTORY_STATUS_OPTIONS: ReadonlyArray<{ value: OrderStatus | 'all'; label: string }> = [
  { value: 'all', label: 'Semua status' },
  { value: 'pending_payment', label: 'Menunggu pembayaran' },
  { value: 'payment_submitted', label: 'Menunggu verifikasi' },
  { value: 'processing', label: 'Pembayaran disetujui' },
  { value: 'ready_for_pickup', label: 'Siap diambil' },
  { value: 'disputed', label: 'Dalam peninjauan' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

function getOrderBadgeVariant(status: OrderStatus, rejectionReason?: string) {
  if (
    status === 'cancelled' ||
    status === 'disputed' ||
    (status === 'pending_payment' && Boolean(rejectionReason))
  ) {
    return 'destructive' as const
  }
  if (status === 'processing' || status === 'ready_for_pickup' || status === 'completed') {
    return 'default' as const
  }
  return 'secondary' as const
}

function OrderListItem({
  order,
  reorderHref,
  now,
}: {
  order: Order
  reorderHref?: string
  now: number | null
}) {
  const photoUrl = order.commodityPhotoUrl ? isSafeOfferPhotoUrl(order.commodityPhotoUrl) : null
  const statusLabel = formatOrderStatusLabel(order.status, order.rejectionReason)
  const badgeVariant = getOrderBadgeVariant(order.status, order.rejectionReason)
  const isPaymentExpired = now !== null && Date.parse(order.paymentDeadline) <= now
  const canContinuePayment = order.status === 'pending_payment' && !isPaymentExpired

  return (
    <div className='flex flex-col gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-border/80 sm:flex-row sm:items-start sm:justify-between'>
      <div className='flex min-w-0 flex-1 gap-3.5'>
        <div className='relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted'>
          {photoUrl ? (
            <Image
              src={photoUrl}
              alt={order.commodityName}
              fill
              sizes='64px'
              loading='eager'
              className='object-cover'
            />
          ) : (
            <Sprout className='size-6 text-muted-foreground' aria-hidden='true' />
          )}
        </div>

        <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge variant={badgeVariant}>{statusLabel}</Badge>
            {order.farmerName && (
              <span className='text-meta font-medium text-foreground'>{order.farmerName}</span>
            )}
            <span className='font-mono text-meta text-muted-foreground'>
              #{order.id.slice(0, 8).toUpperCase()}
            </span>
            <span className='text-meta text-muted-foreground tabular-nums'>
              {formatShortDateId(order.createdAt)}
            </span>
          </div>

          <Link
            href={`/pesanan/${order.id}`}
            className='truncate text-base font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          >
            {order.commodityName}
          </Link>

          <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground'>
            <span className='tabular-nums'>
              {formatWeightKg(order.quantityKg)} ({formatPlainRupiah(order.totalPrice)})
            </span>
            <span className='flex items-center gap-1'>
              <CalendarClock className='size-3.5 shrink-0' aria-hidden='true' />
              <span className='tabular-nums'>{formatNextPickupSlot([order.scheduleSlot])}</span>
            </span>
            <span className='flex items-center gap-1 truncate'>
              <MapPin className='size-3.5 shrink-0' aria-hidden='true' />
              <span className='truncate'>{order.pickupLocation.address}</span>
            </span>
          </div>
        </div>
      </div>

      <div className='flex shrink-0 flex-wrap items-center gap-2 sm:w-32 sm:flex-col sm:items-stretch'>
        {canContinuePayment && (
          <Button
            size='sm'
            nativeButton={false}
            render={<Link href={`/pesanan/${order.id}/bayar`} />}
            className='sm:w-full'
          >
            Lanjut bayar
          </Button>
        )}
        {reorderHref && !canContinuePayment && (
          <Button
            size='sm'
            nativeButton={false}
            render={<Link href={reorderHref} />}
            className='sm:w-full'
          >
            Pesan lagi
          </Button>
        )}
        <Button
          variant='outline'
          size='sm'
          nativeButton={false}
          render={<Link href={`/pesanan/${order.id}`} />}
          className='sm:w-full'
        >
          Lihat detail
        </Button>
      </div>
    </div>
  )
}

function OrdersListSkeleton() {
  return (
    <div className='flex flex-col gap-4' aria-busy='true' aria-label='Memuat daftar pesanan'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
        <Skeleton className='h-10 flex-1 rounded-lg' />
        <Skeleton className='h-10 w-full rounded-lg sm:w-56' />
      </div>
      <div className='flex flex-col gap-3'>
        {[0, 1].map((item) => (
          <div
            key={item}
            className='flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between'
          >
            <div className='flex min-w-0 flex-1 gap-3.5'>
              <Skeleton className='size-16 shrink-0 rounded-lg' />
              <div className='flex min-w-0 flex-1 flex-col gap-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Skeleton className='h-5 w-28 rounded-full' />
                  <Skeleton className='h-4 w-20' />
                  <Skeleton className='h-4 w-24' />
                </div>
                <Skeleton className='h-5 w-48 max-w-full' />
                <div className='flex flex-wrap items-center gap-3'>
                  <Skeleton className='h-4 w-28' />
                  <Skeleton className='h-4 w-36' />
                </div>
              </div>
            </div>
            <div className='flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end'>
              <Skeleton className='h-9 w-28 rounded-lg' />
              <Skeleton className='h-9 w-24 rounded-lg' />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AccountOrdersView() {
  const { data: currentUser } = useCurrentUser()
  const { data: orders = [], isPending, isError, refetch } = useOrders()
  const [activeTab, setActiveTab] = useState<AccountOrdersTab | 'terakhir-dilihat'>('aktif')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')

  const { data: offers, isPending: offersPending } = useOffers()
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    const updateNow = () => setNow(Date.now())
    updateNow()
    const intervalId = setInterval(updateNow, 30_000)
    return () => clearInterval(intervalId)
  }, [])

  const availableOfferIds = new Set(
    offers
      ?.filter(
        (offer) =>
          offer.status === 'active' &&
          offer.availableStockKg >= 0.001 &&
          (now === null || Date.parse(offer.orderDeadline) > now)
      )
      .map((offer) => offer.id)
  )
  const orderTab = activeTab === 'riwayat' ? 'riwayat' : 'aktif'
  const baseTabOrders = filterAccountOrders(orders, {
    tab: orderTab,
    userId: currentUser?.id,
  })
  const filteredOrders = filterAccountOrders(orders, {
    tab: orderTab,
    query,
    statusFilter,
    userId: currentUser?.id,
  })

  const statusOptions = activeTab === 'aktif' ? ACTIVE_STATUS_OPTIONS : HISTORY_STATUS_OPTIONS

  function handleTabChange(nextValue: string) {
    setActiveTab(nextValue as AccountOrdersTab | 'terakhir-dilihat')
    setStatusFilter('all')
    setQuery('')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pesanan Saya</CardTitle>
      </CardHeader>

      <CardContent className='flex flex-col gap-5'>
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList
            variant='line'
            className='h-auto w-full flex-wrap justify-start border-b border-border'
          >
            <TabsTrigger value='aktif' className='flex-none px-4'>
              Aktif
            </TabsTrigger>
            <TabsTrigger value='riwayat' className='flex-none px-4'>
              Riwayat
            </TabsTrigger>
            {currentUser?.role === 'buyer' && (
              <TabsTrigger value='terakhir-dilihat' className='flex-none px-4'>
                Terakhir dilihat
              </TabsTrigger>
            )}
          </TabsList>

          {currentUser?.role === 'buyer' && (
            <TabsContent value='terakhir-dilihat' className='pt-4'>
              <AccountRecentlyViewed key={currentUser.id} userId={currentUser.id} />
            </TabsContent>
          )}
          {activeTab !== 'terakhir-dilihat' && (
            <TabsContent value={activeTab} className='flex flex-col gap-4 pt-4'>
              {isPending ? (
                <OrdersListSkeleton />
              ) : isError ? (
                <Alert variant='destructive'>
                  <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
                    <span>Daftar pesanan gagal dimuat.</span>
                    <Button type='button' variant='outline' size='sm' onClick={() => refetch()}>
                      Coba lagi
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : baseTabOrders.length === 0 ? (
                <Empty className='border border-dashed'>
                  <EmptyHeader>
                    <EmptyMedia variant='icon'>
                      <PackageOpen aria-hidden='true' />
                    </EmptyMedia>
                    <EmptyTitle>
                      {activeTab === 'aktif'
                        ? 'Belum ada pesanan aktif'
                        : 'Belum ada riwayat pesanan'}
                    </EmptyTitle>
                    <EmptyDescription>
                      {activeTab === 'aktif'
                        ? 'Pesanan yang menunggu pembayaran atau siap diambil akan muncul di sini.'
                        : 'Pesanan yang telah selesai atau dibatalkan akan tercatat di sini.'}
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button nativeButton={false} render={<Link href='/pasar' />}>
                      Cari hasil panen
                    </Button>
                  </EmptyContent>
                </Empty>
              ) : (
                <>
                  <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
                    <InputGroup className='flex-1'>
                      <InputGroupAddon align='inline-start'>
                        <Search aria-hidden='true' />
                      </InputGroupAddon>
                      <InputGroupInput
                        type='search'
                        aria-label='Cari pesanan berdasarkan komoditas atau nomor pesanan'
                        placeholder='Cari komoditas atau no. pesanan'
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                    </InputGroup>

                    <Select
                      items={statusOptions}
                      value={statusFilter}
                      onValueChange={(value) =>
                        setStatusFilter((value as OrderStatus | 'all') ?? 'all')
                      }
                    >
                      <SelectTrigger className='w-full sm:w-56' aria-label='Filter status pesanan'>
                        <SelectValue placeholder='Semua status'>
                          {statusOptions.find((opt) => opt.value === statusFilter)?.label}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {statusOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <Empty className='border border-dashed'>
                      <EmptyHeader>
                        <EmptyTitle>Pesanan tidak ditemukan</EmptyTitle>
                        <EmptyDescription>
                          Ubah kata kunci pencarian atau pilih status pesanan lainnya.
                        </EmptyDescription>
                      </EmptyHeader>
                      <EmptyContent>
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          onClick={() => {
                            setQuery('')
                            setStatusFilter('all')
                          }}
                        >
                          Reset filter
                        </Button>
                      </EmptyContent>
                    </Empty>
                  ) : (
                    <div className='flex flex-col gap-3'>
                      {filteredOrders.map((order) => (
                        <OrderListItem
                          key={order.id}
                          order={order}
                          now={now}
                          reorderHref={
                            activeTab === 'riwayat' && !offersPending
                              ? availableOfferIds.has(order.offerId)
                                ? buildOfferDetailHref(order.offerId)
                                : '/pasar?' + new URLSearchParams({ q: order.commodityName })
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </TabsContent>
          )}
        </Tabs>
      </CardContent>
    </Card>
  )
}
