'use client'

import { useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { DatePickerField } from '@/components/ui/date-picker'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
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

      <FieldGroup className='flex-row flex-wrap items-end gap-3'>
        <Field orientation='horizontal' className='w-auto'>
          <FieldLabel htmlFor='report-date-from'>Dari</FieldLabel>
          <DatePickerField
            id='report-date-from'
            value={from}
            onValueChange={setFrom}
            triggerClassName='w-auto'
          />
        </Field>
        <Field orientation='horizontal' className='w-auto'>
          <FieldLabel htmlFor='report-date-to'>Sampai</FieldLabel>
          <DatePickerField
            id='report-date-to'
            value={to}
            onValueChange={setTo}
            triggerClassName='w-auto'
          />
        </Field>
        <Field className='w-auto'>
          <FieldLabel className='sr-only' htmlFor='report-farm-filter'>
            Filter kebun laporan
          </FieldLabel>
          <DashboardFilterSelect
            ariaLabel='Filter kebun laporan'
            value={farmId}
            onValueChange={setFarmId}
            options={farmOptions}
          />
        </Field>
      </FieldGroup>

      {error && (
        <Alert variant='destructive'>
          <AlertCircle aria-hidden='true' />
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
