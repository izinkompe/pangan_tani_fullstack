import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
    <div className='space-y-6'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <Card>
          <CardHeader className='pb-2'>
            <CardDescription>Pangan Tersalurkan</CardDescription>
            <CardTitle className='text-2xl font-bold text-primary'>
              {formatWeightKg(report.totalDistributedKg)}
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Dari {report.completedOrdersCount} pesanan selesai terkonfirmasi
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='pb-2'>
            <CardDescription>Stok Aktif Saat Ini</CardDescription>
            <CardTitle className='text-2xl font-bold'>
              {formatWeightKg(report.activeStockKg)}
            </CardTitle>
          </CardHeader>
          <CardContent className='text-sm text-muted-foreground'>
            Siap dipesan pada penawaran aktif
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='pb-2'>
            <CardDescription>Stok Tidak Layak</CardDescription>
            <CardTitle className='text-2xl font-bold text-destructive'>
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
          <CardTitle className='text-base font-semibold'>
            Distribusi Tersalurkan per Komoditas
          </CardTitle>
          <CardDescription>
            Dihitung dari berat aktual yang dikonfirmasi pembeli pada pesanan selesai.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-6'>
          {report.byCommodity.length === 0 ? (
            <p className='text-sm text-muted-foreground'>
              Belum ada data pesanan selesai atau penawaran pada periode ini.
            </p>
          ) : (
            <>
              <div className='space-y-3' aria-hidden='true'>
                {report.byCommodity.map((item) => {
                  const pct = Math.round((item.distributedKg / maxKg) * 100)
                  return (
                    <div key={item.commodityName} className='space-y-1'>
                      <div className='flex items-center justify-between text-sm'>
                        <span className='font-medium'>{item.commodityName}</span>
                        <span className='font-mono font-semibold tabular-nums'>
                          {formatWeightKg(item.distributedKg)}
                        </span>
                      </div>
                      <div className='h-2.5 w-full overflow-hidden rounded-full bg-muted'>
                        <div
                          className='h-full rounded-full bg-primary transition-all'
                          style={{ width: `${Math.max(pct, item.distributedKg > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className='overflow-x-auto'>
                <Table>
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
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
