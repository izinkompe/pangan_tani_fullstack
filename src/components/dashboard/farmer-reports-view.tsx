'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { AlertCircle } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useFarmerFarms } from '@/hooks/api/use-farmer-management'
import {
  useFarmerDistributionReport,
  useFarmerEarningsSummary,
  useFarmerPayoutHistory,
} from '@/hooks/api/use-farmer-reports'
import { env } from '@/lib/env'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'
import { PayoutHistory } from './farmer/payout-history'
import { SalesOverview } from './farmer/sales-overview'

const DistributionAnalytics = dynamic(
  () => import('./farmer/distribution-analytics').then((mod) => mod.DistributionAnalytics),
  {
    loading: () => <Skeleton className='h-80 w-full' />,
  }
)

export function FarmerReportsView() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [farmId, setFarmId] = useState('all')

  const { data: farms = [] } = useFarmerFarms()
  const {
    data: report,
    isLoading,
    error,
  } = useFarmerDistributionReport({
    from: from || undefined,
    to: to || undefined,
    farmId: farmId === 'all' ? undefined : farmId,
  })

  const showPayoutUi = Boolean(env.NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI)
  const { data: earnings } = useFarmerEarningsSummary({
    from: from || undefined,
    to: to || undefined,
  })
  const { data: payouts } = useFarmerPayoutHistory()

  const farmOptions = useMemo(
    () => [
      { value: 'all', label: 'Semua kebun' },
      ...farms.map((farm) => ({ value: farm.id, label: farm.name })),
    ],
    [farms]
  )

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Laporan Pangan Tersalurkan'
        subtitle='Pantau total hasil panen yang berhasil disalurkan, sisa stok aktif, dan stok tidak layak.'
      />

      <div className='flex flex-wrap items-center gap-3'>
        <div className='flex items-center gap-2'>
          <span className='text-sm text-muted-foreground'>Dari</span>
          <Input
            type='date'
            aria-label='Tanggal mulai laporan'
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className='h-10 w-auto'
          />
        </div>
        <div className='flex items-center gap-2'>
          <span className='text-sm text-muted-foreground'>Sampai</span>
          <Input
            type='date'
            aria-label='Tanggal akhir laporan'
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className='h-10 w-auto'
          />
        </div>
        <DashboardFilterSelect
          ariaLabel='Filter kebun laporan'
          value={farmId}
          onValueChange={setFarmId}
          options={farmOptions}
        />
      </div>

      {error && (
        <Alert variant='destructive'>
          <AlertCircle className='size-4' />
          <AlertTitle>Gagal memuat laporan</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading || !report ? (
        <Skeleton className='h-80 w-full' />
      ) : (
        <DistributionAnalytics report={report} />
      )}

      {showPayoutUi && earnings && <SalesOverview summary={earnings} />}
      {showPayoutUi && payouts && <PayoutHistory history={payouts} />}
    </div>
  )
}
