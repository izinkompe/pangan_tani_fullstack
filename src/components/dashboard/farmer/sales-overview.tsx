import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'
import type { FarmerEarningsSummary } from '@/lib/server/reports/farmer-reports.dto'

export function SalesOverview({ summary }: { summary: FarmerEarningsSummary }) {
  if (!summary.featureEnabled) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ringkasan Nilai Transaksi &amp; Hak Dana</CardTitle>
        <CardDescription>
          Pemisahan nilai penjualan terkonfirmasi, pengembalian dana, dan status pencairan ke
          rekening petani.
        </CardDescription>
      </CardHeader>
      <CardContent className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Penjualan Kotor Terverifikasi</CardDescription>
            <CardTitle className='type-kpi font-mono tabular-nums'>
              {formatCurrency(summary.grossSalesIdr)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Total Refund / Pembatalan</CardDescription>
            <CardTitle className='type-kpi font-mono text-destructive tabular-nums'>
              {formatCurrency(summary.refundTotalIdr)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Biaya Gateway Pembayaran</CardDescription>
            <CardTitle className='type-kpi font-mono tabular-nums'>
              {formatCurrency(summary.gatewayFeeIdr)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Hak Bersih Petani</CardDescription>
            <CardTitle className='type-kpi font-mono text-primary tabular-nums'>
              {formatCurrency(summary.netEntitlementIdr)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Sudah Dicairkan (Payout)</CardDescription>
            <CardTitle className='type-kpi font-mono tabular-nums'>
              {formatCurrency(summary.disbursedPayoutIdr)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size='sm'>
          <CardHeader>
            <CardDescription>Menunggu Pencairan</CardDescription>
            <CardTitle className='type-kpi font-mono tabular-nums'>
              {formatCurrency(summary.pendingSettlementIdr)}
            </CardTitle>
          </CardHeader>
        </Card>
      </CardContent>
    </Card>
  )
}
