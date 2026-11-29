'use client'

import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { AdminPaymentItem, PaymentAttemptStatus } from '@/types/api/admin'

interface PaymentMonitoringTableProps {
  payments: AdminPaymentItem[]
  onSelectPayment: (payment: AdminPaymentItem) => void
}

const STATUS_META: Record<
  PaymentAttemptStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  unpaid: { label: 'Belum Bayar', variant: 'secondary' },
  pending: { label: 'Menunggu', variant: 'secondary' },
  paid: { label: 'Terbayar', variant: 'default' },
  failed: { label: 'Gagal', variant: 'destructive' },
  expired: { label: 'Kedaluwarsa', variant: 'outline' },
  refunded: { label: 'Dikembalikan', variant: 'outline' },
  anomaly: { label: 'Anomali', variant: 'destructive' },
}

export function PaymentMonitoringTable({ payments, onSelectPayment }: PaymentMonitoringTableProps) {
  return (
    <Table responsiveLayout='scroll' aria-label='Daftar transaksi pembayaran'>
      <TableHeader>
        <TableRow>
          <TableHead>Komoditas & Pembeli</TableHead>
          <TableHead>Toko Petani</TableHead>
          <TableHead>Nominal</TableHead>
          <TableHead>Metode</TableHead>
          <TableHead>Status Internal</TableHead>
          <TableHead>Sinkronisasi Terakhir</TableHead>
          <TableHead className='text-right'>Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {payments.map((item) => {
          const statusMeta = STATUS_META[item.status]
          const formattedAmount = `Rp ${item.amount.toLocaleString('id-ID')}`
          const formattedSync = item.lastSyncedAt
            ? new Date(item.lastSyncedAt).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '-'

          return (
            <TableRow key={item.id}>
              <TableCell>
                <div className='flex flex-col gap-0.5'>
                  <span className='font-medium text-foreground'>{item.commodityName}</span>
                  <span className='text-meta text-muted-foreground'>Pembeli: {item.buyerName}</span>
                </div>
              </TableCell>
              <TableCell>
                <span className='font-medium text-foreground'>{item.storeName}</span>
              </TableCell>
              <TableCell className='font-mono font-medium text-foreground'>
                {formattedAmount}
              </TableCell>
              <TableCell>
                <span className='text-meta text-muted-foreground'>{item.method || 'Snap'}</span>
              </TableCell>
              <TableCell>
                <div className='flex items-center gap-1.5'>
                  <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                  {item.isAnomaly && (
                    <AlertTriangle
                      className='text-destructive'
                      aria-label='Terdeteksi anomali pembayaran'
                    />
                  )}
                </div>
              </TableCell>
              <TableCell className='font-mono text-meta text-muted-foreground tabular-nums'>
                {formattedSync}
              </TableCell>
              <TableCell className='text-right'>
                <Button
                  variant='outline'
                  size='sm'
                  className='min-h-11'
                  onClick={() => onSelectPayment(item)}
                >
                  <RefreshCw data-icon='inline-start' />
                  Rekonsiliasi
                </Button>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
