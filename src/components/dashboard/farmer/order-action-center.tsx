'use client'

import Link from 'next/link'
import {
  AlertTriangle,
  CalendarClock,
  MessageSquareWarning,
  PackageCheck,
  RotateCcw,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { formatWeightKg } from '@/lib/format'
import type { Complaint } from '@/types/api/complaints'
import type { Order } from '@/types/api/orders'

export interface OrderActionSummary {
  pendingProcessing: Order[]
  upcomingTodayPickups: Order[]
  openComplaints: Complaint[]
  pendingRestock: Order[]
}

export function summarizeOrderActions(
  orders: Order[],
  complaints: Complaint[],
  todayDate: string
): OrderActionSummary {
  return {
    pendingProcessing: orders.filter((order) => order.status === 'processing'),
    upcomingTodayPickups: orders.filter(
      (order) =>
        order.scheduleSlot.date === todayDate &&
        (order.status === 'processing' || order.status === 'ready_for_pickup')
    ),
    openComplaints: complaints.filter(
      (complaint) => complaint.status === 'open' || complaint.status === 'in_investigation'
    ),
    pendingRestock: orders.filter(
      (order) => order.status === 'cancelled' && !order.restockDecision
    ),
  }
}

export function OrderActionCenter({
  orders,
  complaints,
  todayDate,
  isLoading,
}: {
  orders: Order[]
  complaints: Complaint[]
  todayDate: string
  isLoading?: boolean
}) {
  if (isLoading) {
    return <Skeleton className='h-48 w-full' />
  }

  const summary = summarizeOrderActions(orders, complaints, todayDate)
  const totalActions =
    summary.pendingProcessing.length +
    summary.upcomingTodayPickups.length +
    summary.openComplaints.length +
    summary.pendingRestock.length

  return (
    <Card>
      <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-2'>
        <div>
          <CardTitle>Pusat Aksi Operasional</CardTitle>
          <CardDescription>
            Prioritas pekerjaan yang perlu ditindaklanjuti hari ini.
          </CardDescription>
        </div>
        <Badge variant={totalActions > 0 ? 'default' : 'secondary'}>
          {totalActions} perlu tindakan
        </Badge>
      </CardHeader>
      <CardContent>
        {totalActions === 0 ? (
          <Empty className='border border-dashed'>
            <EmptyHeader>
              <EmptyTitle>Semua tugas telah tertangani</EmptyTitle>
              <EmptyDescription>
                Semua pesanan, jadwal pickup, dan klarifikasi telah tertangani.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            <Card size='sm'>
              <CardContent className='flex items-start justify-between gap-3'>
                <div className='flex items-start gap-3'>
                  <PackageCheck
                    className='mt-0.5 size-5 shrink-0 text-primary'
                    aria-hidden='true'
                  />
                  <div>
                    <p className='text-sm font-semibold'>Pesanan terbayar perlu disiapkan</p>
                    <p className='text-sm text-muted-foreground'>
                      {summary.pendingProcessing.length} pesanan siap dipacking
                      {summary.pendingProcessing[0]
                        ? ` · ${summary.pendingProcessing[0].commodityName} (${formatWeightKg(summary.pendingProcessing[0].quantityKg)})`
                        : ''}
                    </p>
                  </div>
                </div>
                <Button
                  size='sm'
                  variant='outline'
                  nativeButton={false}
                  render={<Link href='/dashboard/pesanan' />}
                >
                  Proses
                </Button>
              </CardContent>
            </Card>

            <Card size='sm'>
              <CardContent className='flex items-start justify-between gap-3'>
                <div className='flex items-start gap-3'>
                  <CalendarClock
                    className='mt-0.5 size-5 shrink-0 text-primary'
                    aria-hidden='true'
                  />
                  <div>
                    <p className='text-sm font-semibold'>Agenda pickup hari ini</p>
                    <p className='text-sm text-muted-foreground'>
                      {summary.upcomingTodayPickups.length} jadwal pengambilan tanggal {todayDate}
                    </p>
                  </div>
                </div>
                <Button
                  size='sm'
                  variant='outline'
                  nativeButton={false}
                  render={<Link href='/dashboard/pesanan?tab=today' />}
                >
                  Lihat
                </Button>
              </CardContent>
            </Card>

            <Card size='sm'>
              <CardContent className='flex items-start justify-between gap-3'>
                <div className='flex items-start gap-3'>
                  <RotateCcw className='mt-0.5 size-5 shrink-0 text-primary' aria-hidden='true' />
                  <div>
                    <p className='text-sm font-semibold'>Keputusan restock pesanan batal</p>
                    <p className='text-sm text-muted-foreground'>
                      {summary.pendingRestock.length} pesanan batal menunggu keputusan stok
                    </p>
                  </div>
                </div>
                <Button
                  size='sm'
                  variant='outline'
                  nativeButton={false}
                  render={<Link href='/dashboard/pesanan' />}
                >
                  Putuskan
                </Button>
              </CardContent>
            </Card>

            <Card size='sm'>
              <CardContent className='flex items-start justify-between gap-3'>
                <div className='flex items-start gap-3'>
                  {summary.openComplaints.length > 0 ? (
                    <AlertTriangle
                      className='mt-0.5 size-5 shrink-0 text-destructive'
                      aria-hidden='true'
                    />
                  ) : (
                    <MessageSquareWarning
                      className='mt-0.5 size-5 shrink-0 text-muted-foreground'
                      aria-hidden='true'
                    />
                  )}
                  <div>
                    <p className='text-sm font-semibold'>Klarifikasi &amp; pengaduan terbuka</p>
                    <p className='text-sm text-muted-foreground'>
                      {summary.openComplaints.length} pengaduan menunggu tanggapan petani
                    </p>
                  </div>
                </div>
                <Button
                  size='sm'
                  variant='outline'
                  nativeButton={false}
                  render={<Link href='/dashboard/pengaduan' />}
                >
                  Tanggapi
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
