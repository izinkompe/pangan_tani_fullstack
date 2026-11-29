'use client'

import { useState } from 'react'
import { AlertCircle, FileSpreadsheet } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCarbonFactors, useDistributionStats } from '@/hooks/api/use-admin'
import { CarbonCoverageCard } from './admin/carbon-coverage'
import { DistributionCharts } from './admin/distribution-charts'
import { ExportPreview } from './admin/export-preview'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

const PERIOD_OPTIONS = [
  { value: 'all', label: 'Semua Periode' },
  { value: '30d', label: '30 Hari Terakhir' },
  { value: '90d', label: '90 Hari Terakhir' },
  { value: 'year', label: 'Tahun 2026' },
] as const

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'Semua Kategori' },
  { value: 'Sayuran', label: 'Sayuran' },
  { value: 'Buah', label: 'Buah' },
  { value: 'Padi & Biji-bijian', label: 'Padi & Biji-bijian' },
  { value: 'Umbi-umbian', label: 'Umbi-umbian' },
  { value: 'Rempah', label: 'Rempah' },
] as const

export function AdminStatistikView() {
  const [period, setPeriod] = useState<string>('all')
  const [category, setCategory] = useState<string>('all')
  const [exportOpen, setExportOpen] = useState(false)

  const dateFrom =
    period === '30d'
      ? '2026-10-29T00:00:00.000Z'
      : period === '90d'
        ? '2026-08-30T00:00:00.000Z'
        : period === 'year'
          ? '2026-01-01T00:00:00.000Z'
          : undefined

  const activeFilters = {
    dateFrom,
    category: category !== 'all' ? category : undefined,
  }

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
  } = useDistributionStats(activeFilters)

  const { data: factors = [], isLoading: factorsLoading } = useCarbonFactors()

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <DashboardPageHeader
          title='Statistik Distribusi'
          subtitle='Monitoring penyaluran komoditas, dampak lingkungan, dan cakupan metodologi'
        />
        <Button className='min-h-11 w-full sm:w-auto' onClick={() => setExportOpen(true)}>
          <FileSpreadsheet data-icon='inline-start' />
          Ekspor Laporan CSV
        </Button>
      </div>

      <div className='flex flex-wrap items-center gap-3'>
        <DashboardFilterSelect
          ariaLabel='Filter periode statistik'
          value={period}
          onValueChange={setPeriod}
          options={PERIOD_OPTIONS}
          className='min-h-11 w-full sm:w-48'
        />
        <DashboardFilterSelect
          ariaLabel='Filter kategori komoditas'
          value={category}
          onValueChange={setCategory}
          options={CATEGORY_OPTIONS}
          className='min-h-11 w-full sm:w-48'
        />
      </div>

      {statsError && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>Gagal memuat statistik distribusi platform.</AlertDescription>
        </Alert>
      )}

      {statsLoading ? (
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <Skeleton className='h-28 w-full' />
          <Skeleton className='h-28 w-full' />
          <Skeleton className='h-28 w-full' />
        </div>
      ) : (
        stats && (
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            <Card className='min-w-0'>
              <CardHeader className='pb-2'>
                <CardDescription>Total distribusi</CardDescription>
                <CardTitle className='type-kpi font-mono tabular-nums'>
                  {stats.totalDistributedWeightKg.toLocaleString('id-ID')} kg
                </CardTitle>
              </CardHeader>
              <CardContent className='text-meta text-muted-foreground'>
                Pangan Tersalurkan: {stats.totalRescuedFoodKg.toLocaleString('id-ID')} kg
              </CardContent>
            </Card>
            <Card className='min-w-0'>
              <CardHeader className='pb-2'>
                <CardDescription>Emisi karbon tercegah</CardDescription>
                <CardTitle className='type-kpi font-mono tabular-nums'>
                  {stats.totalCarbonSavedKgCo2e.toLocaleString('id-ID')} kg CO2e
                </CardTitle>
              </CardHeader>
              <CardContent className='text-meta text-muted-foreground'>
                {stats.totalCompletedTransactions.toLocaleString('id-ID')} transaksi selesai
              </CardContent>
            </Card>
            <Card className='min-w-0'>
              <CardHeader className='pb-2'>
                <CardDescription>Partisipasi pengguna</CardDescription>
                <CardTitle className='type-kpi font-mono tabular-nums'>
                  {stats.activeFarmersCount + stats.activeBuyersCount} akun
                </CardTitle>
              </CardHeader>
              <CardContent className='text-meta text-muted-foreground'>
                {stats.activeFarmersCount} petani · {stats.activeBuyersCount} pembeli
              </CardContent>
            </Card>
          </div>
        )
      )}

      {stats?.carbonCoverage && <CarbonCoverageCard coverage={stats.carbonCoverage} />}

      {stats && (
        <DistributionCharts
          byCategory={stats.byCategory ?? []}
          byArea={stats.byArea ?? []}
          totalDistributedWeightKg={stats.totalDistributedWeightKg}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Faktor Emisi Karbon Komoditas</CardTitle>
          <CardDescription>
            Basis konversi faktor emisi resmi yang digunakan dalam perhitungan karbon tercegah
          </CardDescription>
        </CardHeader>
        <CardContent>
          {factorsLoading ? (
            <Skeleton className='h-36 w-full' />
          ) : (
            <div className='flex flex-col gap-3'>
              {factors.map((factor) => (
                <Card key={factor.id} size='sm'>
                  <CardContent className='flex flex-col justify-between gap-2 sm:flex-row sm:items-center'>
                    <div className='flex min-w-0 flex-col gap-0.5'>
                      <span className='font-medium text-foreground'>{factor.commodityName}</span>
                      <span className='text-meta text-muted-foreground'>
                        {factor.source} · Versi {factor.version}
                      </span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Badge variant='outline'>{factor.category}</Badge>
                      <span className='font-mono text-sm font-semibold text-foreground'>
                        {factor.factorKgCo2ePerKg} kg CO2e/kg
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ExportPreview open={exportOpen} onOpenChange={setExportOpen} filters={activeFilters} />
    </div>
  )
}
