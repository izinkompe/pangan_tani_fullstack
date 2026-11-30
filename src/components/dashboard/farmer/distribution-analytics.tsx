import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatWeightKg } from '@/lib/format'
import type { DistributionReport } from '@/lib/server/reports/farmer-reports.dto'

export function DistributionAnalytics({ report }: { report: DistributionReport }) {
  const maxKg = Math.max(1, ...report.byCommodity.map((item) => item.distributedKg))

  return (
    <div className='flex flex-col gap-6'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Pangan Tersalurkan</CardDescription>
            <CardTitle className='type-kpi text-primary tabular-nums'>
              {formatWeightKg(report.totalDistributedKg)}
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Dari {report.completedOrdersCount} pesanan selesai terkonfirmasi
          </CardContent>
        </Card>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Stok Aktif Saat Ini</CardDescription>
            <CardTitle className='type-kpi tabular-nums'>
              {formatWeightKg(report.activeStockKg)}
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Siap dipesan pada penawaran aktif
          </CardContent>
        </Card>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Stok Tidak Layak</CardDescription>
            <CardTitle className='type-kpi text-destructive tabular-nums'>
              {formatWeightKg(report.unfitStockKg)}
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Tercatat rusak/susut selama masa penawaran
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Distribusi Tersalurkan per Komoditas</CardTitle>
          <CardDescription>
            Dihitung dari berat aktual yang dikonfirmasi pembeli pada pesanan selesai.
          </CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-6'>
          {report.byCommodity.length === 0 ? (
            <Empty className='border border-dashed'>
              <EmptyHeader>
                <EmptyTitle>Belum ada data distribusi</EmptyTitle>
                <EmptyDescription>
                  Belum ada data pesanan selesai atau penawaran pada periode ini.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              <div className='flex flex-col gap-3' aria-hidden='true'>
                {report.byCommodity.map((item) => {
                  const pct = Math.round((item.distributedKg / maxKg) * 100)
                  const barValue = item.distributedKg > 0 ? Math.max(pct, 4) : 0
                  return (
                    <Progress key={item.commodityName} value={barValue} className='gap-1.5'>
                      <ProgressLabel>{item.commodityName}</ProgressLabel>
                      <ProgressValue>{() => formatWeightKg(item.distributedKg)}</ProgressValue>
                    </Progress>
                  )
                })}
              </div>

              <Table responsiveLayout='scroll'>
                <TableHeader>
                  <TableRow>
                    <TableHead>Komoditas</TableHead>
                    <TableHead className='text-right'>Pesanan Selesai</TableHead>
                    <TableHead className='text-right'>Tersalurkan</TableHead>
                    <TableHead className='text-right'>Stok Aktif</TableHead>
                    <TableHead className='text-right'>Tidak Layak</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.byCommodity.map((item) => (
                    <TableRow key={item.commodityName}>
                      <TableCell className='font-medium'>{item.commodityName}</TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {item.completedOrdersCount}
                      </TableCell>
                      <TableCell className='text-right font-medium text-primary tabular-nums'>
                        {formatWeightKg(item.distributedKg)}
                      </TableCell>
                      <TableCell className='text-right tabular-nums'>
                        {formatWeightKg(item.activeStockKg)}
                      </TableCell>
                      <TableCell className='text-right text-destructive tabular-nums'>
                        {formatWeightKg(item.unfitStockKg)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
