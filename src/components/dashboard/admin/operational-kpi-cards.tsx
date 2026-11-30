'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { AdminOverviewKpis } from '@/types/api/admin'

interface OperationalKpiCardsProps {
  kpis: AdminOverviewKpis
}

export function OperationalKpiCards({ kpis }: OperationalKpiCardsProps) {
  const queueTotal = kpis.pendingVerificationsCount + kpis.revisionNeededCount

  return (
    <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
      <Link
        href='/dashboard/admin/statistik'
        className='group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:col-span-5'
      >
        <Card className='h-full transition-colors group-hover:border-primary/40'>
          <CardHeader className='flex flex-row items-start justify-between gap-2 pb-2'>
            <div className='flex flex-col gap-1'>
              <CardDescription>Pangan Tersalurkan</CardDescription>
              <CardTitle className='type-kpi font-mono tabular-nums'>
                {kpis.totalRescuedFoodKg.toLocaleString('id-ID')} kg
              </CardTitle>
            </div>
            <ArrowUpRight className='text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5' />
          </CardHeader>
          <CardContent className='flex flex-wrap gap-x-6 gap-y-1 text-meta text-muted-foreground'>
            <span>{kpis.totalCompletedTransactions.toLocaleString('id-ID')} transaksi selesai</span>
            <span>{kpis.verifiedFarmersCount.toLocaleString('id-ID')} petani terverifikasi</span>
          </CardContent>
        </Card>
      </Link>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7'>
        <Link
          href='/dashboard/admin/verifikasi?status=pending'
          className='group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <Card className='h-full transition-colors group-hover:border-primary/40'>
            <CardHeader className='flex flex-row items-start justify-between gap-2 pb-1'>
              <CardDescription>Antrean Verifikasi</CardDescription>
              <ArrowUpRight className='text-muted-foreground' />
            </CardHeader>
            <CardContent className='flex flex-col gap-1'>
              <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
                {queueTotal.toLocaleString('id-ID')}
              </span>
              <span className='text-meta text-muted-foreground'>
                {kpis.pendingVerificationsCount} menunggu, {kpis.revisionNeededCount} revisi
              </span>
            </CardContent>
          </Card>
        </Link>

        <Link
          href='/dashboard/admin/pesanan'
          className='group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <Card className='h-full transition-colors group-hover:border-primary/40'>
            <CardHeader className='flex flex-row items-start justify-between gap-2 pb-1'>
              <CardDescription>Pesanan Aktif</CardDescription>
              <ArrowUpRight className='text-muted-foreground' />
            </CardHeader>
            <CardContent className='flex flex-col gap-1'>
              <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
                {kpis.activeOrdersCount.toLocaleString('id-ID')}
              </span>
              <span className='text-meta text-muted-foreground'>
                {kpis.pendingPaymentsCount.toLocaleString('id-ID')} pembayaran menunggu
              </span>
            </CardContent>
          </Card>
        </Link>

        <Card className='sm:col-span-2'>
          <CardContent className='flex flex-wrap items-center justify-between gap-4 py-4'>
            <div className='flex flex-col gap-0.5'>
              <span className='text-meta text-muted-foreground'>Pengaduan Terbuka</span>
              <span className='font-mono text-xl font-semibold tabular-nums text-foreground'>
                {kpis.openComplaintsCount.toLocaleString('id-ID')} kasus
              </span>
            </div>
            <span className='text-meta text-muted-foreground'>
              Pantau penyelesaian sengketa dan ketidaksesuaian berat pada antrean prioritas
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
