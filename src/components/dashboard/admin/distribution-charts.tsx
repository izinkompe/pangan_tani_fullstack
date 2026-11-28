'use client'

import { MapPin, Tag } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import type { AreaDistributionItem, CategoryDistributionItem } from '@/types/api/admin'

interface DistributionChartsProps {
  byCategory: CategoryDistributionItem[]
  byArea: AreaDistributionItem[]
  totalDistributedWeightKg: number
}

export function DistributionCharts({
  byCategory,
  byArea,
  totalDistributedWeightKg,
}: DistributionChartsProps) {
  const maxCategoryWeight = Math.max(...byCategory.map((c) => c.totalWeightKg), 1)
  const maxAreaWeight = Math.max(...byArea.map((a) => a.totalWeightKg), 1)

  return (
    <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
      <Card className='min-w-0'>
        <CardHeader>
          <div className='flex items-center gap-2'>
            <Tag className='text-primary' />
            <CardTitle className='text-base font-semibold'>
              Distribusi per Kategori Komoditas
            </CardTitle>
          </div>
          <CardDescription>Penyaluran pangan berdasarkan kelompok komoditas panen</CardDescription>
        </CardHeader>
        <CardContent>
          {byCategory.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Tidak ada data kategori</EmptyTitle>
                <EmptyDescription>Belum ada transaksi selesai pada kategori ini.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className='flex flex-col gap-4'>
              {byCategory.map((cat) => {
                const percent =
                  totalDistributedWeightKg > 0
                    ? ((cat.totalWeightKg / totalDistributedWeightKg) * 100).toFixed(1)
                    : '0'
                const barFillPercent = (cat.totalWeightKg / maxCategoryWeight) * 100

                return (
                  <div key={cat.category} className='flex flex-col gap-1.5'>
                    <div className='flex items-center justify-between text-sm'>
                      <div className='flex items-center gap-2'>
                        <span className='font-medium text-foreground'>{cat.category}</span>
                        <Badge variant='outline'>{cat.transactionCount} transaksi</Badge>
                      </div>
                      <div className='flex items-center gap-2'>
                        <span className='font-mono font-medium text-foreground'>
                          {cat.totalWeightKg.toLocaleString('id-ID')} kg
                        </span>
                        <span className='font-mono text-meta text-muted-foreground'>
                          ({percent}%)
                        </span>
                      </div>
                    </div>
                    <Progress value={barFillPercent} />
                    <div className='flex justify-between text-meta text-muted-foreground'>
                      <span>Karbon tercegah:</span>
                      <span className='font-mono tabular-nums'>
                        {cat.carbonSavedKgCo2e.toLocaleString('id-ID')} kg CO2e
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className='min-w-0'>
        <CardHeader>
          <div className='flex items-center gap-2'>
            <MapPin className='text-primary' />
            <CardTitle className='text-base font-semibold'>Distribusi Wilayah Teratas</CardTitle>
          </div>
          <CardDescription>Pusat konsentrasi penyaluran bahan pangan lokal</CardDescription>
        </CardHeader>
        <CardContent>
          {byArea.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Tidak ada data wilayah</EmptyTitle>
                <EmptyDescription>Belum ada transaksi selesai di wilayah ini.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className='flex flex-col gap-4'>
              {byArea.map((area) => {
                const percent =
                  totalDistributedWeightKg > 0
                    ? ((area.totalWeightKg / totalDistributedWeightKg) * 100).toFixed(1)
                    : '0'
                const barFillPercent = (area.totalWeightKg / maxAreaWeight) * 100

                return (
                  <div key={area.areaName} className='flex flex-col gap-1.5'>
                    <div className='flex items-center justify-between text-sm'>
                      <div className='flex items-center gap-2'>
                        <span className='font-medium text-foreground'>{area.areaName}</span>
                        <Badge variant='outline'>{area.transactionCount} transaksi</Badge>
                      </div>
                      <div className='flex items-center gap-2'>
                        <span className='font-mono font-medium text-foreground'>
                          {area.totalWeightKg.toLocaleString('id-ID')} kg
                        </span>
                        <span className='font-mono text-meta text-muted-foreground'>
                          ({percent}%)
                        </span>
                      </div>
                    </div>
                    <Progress value={barFillPercent} />
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
