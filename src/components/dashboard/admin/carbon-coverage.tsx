'use client'

import { AlertCircle, Leaf } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import type { CarbonCoverage } from '@/types/api/admin'

interface CarbonCoverageCardProps {
  coverage: CarbonCoverage
}

export function CarbonCoverageCard({ coverage }: CarbonCoverageCardProps) {
  return (
    <Card className='min-w-0'>
      <CardHeader className='pb-2'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex items-center gap-2'>
            <Leaf className='text-primary' />
            <CardTitle className='text-base font-semibold'>Cakupan Metodologi Karbon</CardTitle>
          </div>
          <Badge variant='outline'>{coverage.methodologyVersion}</Badge>
        </div>
        <CardDescription>
          Transparansi data emisi: bobot tanpa faktor terdaftar tidak diberi angka estimasi tiruan
        </CardDescription>
      </CardHeader>

      <CardContent className='flex flex-col gap-4'>
        <div className='flex flex-col gap-2'>
          <div className='flex items-center justify-between text-sm'>
            <span className='font-medium text-foreground'>Persentase Cakupan Faktor Emisi</span>
            <span className='font-mono font-semibold tabular-nums text-foreground'>
              {coverage.coveragePercent}%
            </span>
          </div>
          <Progress value={coverage.coveragePercent} />
        </div>

        <div className='grid grid-cols-1 gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-2'>
          <div className='flex flex-col gap-0.5'>
            <span className='text-muted-foreground'>Bobot Tercakup Faktor Emisi</span>
            <span className='font-mono text-base font-semibold text-foreground'>
              {coverage.eligibleWeightKg.toLocaleString('id-ID')} kg
            </span>
            <span className='text-meta text-muted-foreground'>
              Memiliki standar konversi kg CO2e resmi
            </span>
          </div>

          <div className='flex flex-col gap-0.5'>
            <span className='text-muted-foreground'>Bobot Belum Memiliki Faktor</span>
            <span className='font-mono text-base font-semibold text-foreground'>
              {coverage.ineligibleWeightKg.toLocaleString('id-ID')} kg
            </span>
            <span className='text-meta text-muted-foreground'>
              Disajikan jujur tanpa proyeksi palsu
            </span>
          </div>
        </div>

        {coverage.ineligibleWeightKg > 0 && (
          <Alert>
            <AlertCircle />
            <AlertDescription className='text-meta'>
              Sebagian komoditas belum memiliki faktor emisi karbon terverifikasi. Nilai penghematan
              emisi dihitung murni dari data yang telah tervalidasi oleh standar metodologi.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
