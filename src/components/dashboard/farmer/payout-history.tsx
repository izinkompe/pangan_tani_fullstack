import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency, formatDate } from '@/lib/format'
import type { FarmerPayoutHistory, FarmerPayoutItem } from '@/lib/server/reports/farmer-reports.dto'

const PAYOUT_STATUS_LABELS: Record<FarmerPayoutItem['status'], string> = {
  paid: 'Terbayar (Settlement)',
  completed: 'Pesanan Selesai',
  payout_paid: 'Dana Disalurkan',
}

export function PayoutHistory({ history }: { history: FarmerPayoutHistory }) {
  if (!history.featureEnabled) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat Transaksi &amp; Penyaluran Dana</CardTitle>
        <CardDescription>
          Status pembayaran pembeli dipisahkan dari status penyaluran dana ke rekening petani.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {history.items.length === 0 ? (
          <Empty className='border border-dashed'>
            <EmptyHeader>
              <EmptyTitle>Belum ada riwayat transaksi</EmptyTitle>
              <EmptyDescription>Belum ada riwayat transaksi terverifikasi.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table responsiveLayout='scroll'>
            <TableHeader>
              <TableRow>
                <TableHead>Komoditas &amp; Pembeli</TableHead>
                <TableHead>Tanggal Settlement</TableHead>
                <TableHead className='text-right'>Nilai Kotor</TableHead>
                <TableHead className='text-right'>Hak Bersih</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className='font-medium'>{item.commodityName}</div>
                    <div className='text-meta text-muted-foreground'>
                      {item.buyerName ?? formatDate(item.settledAt)}
                    </div>
                  </TableCell>
                  <TableCell>{formatDate(item.settledAt)}</TableCell>
                  <TableCell className='text-right font-mono tabular-nums'>
                    {formatCurrency(item.grossAmountIdr)}
                  </TableCell>
                  <TableCell className='text-right font-mono font-medium tabular-nums'>
                    {formatCurrency(item.netAmountIdr)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.status === 'payout_paid' ? 'default' : 'secondary'}>
                      {PAYOUT_STATUS_LABELS[item.status]}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
