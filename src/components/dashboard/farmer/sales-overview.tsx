import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'
import type { FarmerEarningsSummary } from '@/lib/server/reports/farmer-reports.dto'

export function SalesOverview({ summary }: { summary: FarmerEarningsSummary }) {
  if (!summary.featureEnabled) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-base font-semibold'>
          Ringkasan Nilai Transaksi &amp; Hak Dana
        </CardTitle>
        <CardDescription>
          Pemisahan nilai penjualan terkonfirmasi, pengembalian dana, dan status pencairan ke
          rekening petani.
        </CardDescription>
      </CardHeader>
      <CardContent className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        <div className='rounded-lg border p-3'>
          <p className='text-meta text-muted-foreground'>Penjualan Kotor Terverifikasi</p>
          <p className='mt-1 font-mono text-lg font-bold tabular-nums'>
            {formatCurrency(summary.grossSalesIdr)}
          </p>
        </div>
        <div className='rounded-lg border p-3'>
          <p className='text-meta text-muted-foreground'>Total Refund / Pembatalan</p>
          <p className='mt-1 font-mono text-lg font-bold text-destructive tabular-nums'>
            {formatCurrency(summary.refundTotalIdr)}
          </p>
        </div>
        <div className='rounded-lg border p-3'>
          <p className='text-meta text-muted-foreground'>Biaya Gateway Pembayaran</p>
          <p className='mt-1 font-mono text-lg font-bold tabular-nums'>
            {formatCurrency(summary.gatewayFeeIdr)}
          </p>
        </div>
        <div className='rounded-lg border p-3'>
          <p className='text-meta text-muted-foreground'>Hak Bersih Petani</p>
          <p className='mt-1 font-mono text-lg font-bold text-primary tabular-nums'>
            {formatCurrency(summary.netEntitlementIdr)}
          </p>
        </div>
        <div className='rounded-lg border p-3'>
          <p className='text-meta text-muted-foreground'>Sudah Dicairkan (Payout)</p>
          <p className='mt-1 font-mono text-lg font-bold tabular-nums'>
            {formatCurrency(summary.disbursedPayoutIdr)}
          </p>
        </div>
        <div className='rounded-lg border p-3'>
          <p className='text-meta text-muted-foreground'>Menunggu Pencairan</p>
          <p className='mt-1 font-mono text-lg font-bold tabular-nums'>
            {formatCurrency(summary.pendingSettlementIdr)}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
