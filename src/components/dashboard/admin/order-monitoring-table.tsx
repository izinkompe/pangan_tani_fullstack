'use client'

import { AlertTriangle, Eye, MessageSquareWarning } from 'lucide-react'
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
import type { AdminOrderItem } from '@/types/api/admin'
import type { OrderStatus } from '@/types/api/orders'

interface OrderMonitoringTableProps {
  orders: AdminOrderItem[]
  onSelectOrder: (order: AdminOrderItem) => void
}

const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending_payment: { label: 'Menunggu Bayar', variant: 'secondary' },
  payment_submitted: { label: 'Bukti Terkirim', variant: 'secondary' },
  processing: { label: 'Diproses', variant: 'default' },
  ready_for_pickup: { label: 'Siap Diambil', variant: 'default' },
  completed: { label: 'Selesai', variant: 'default' },
  cancelled: { label: 'Dibatalkan', variant: 'destructive' },
  disputed: { label: 'Sengketa', variant: 'destructive' },
}

export function OrderMonitoringTable({ orders, onSelectOrder }: OrderMonitoringTableProps) {
  return (
    <Table responsiveLayout='scroll' aria-label='Daftar transaksi monitoring pesanan'>
      <TableHeader>
        <TableRow>
          <TableHead>Komoditas & Pembeli</TableHead>
          <TableHead>Petani & Toko</TableHead>
          <TableHead>Kuantitas & Total</TableHead>
          <TableHead>Jadwal Ambil</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Indikator</TableHead>
          <TableHead className='text-right'>Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map((item) => {
          const statusMeta = ORDER_STATUS_LABELS[item.status]
          const formattedTotal = `Rp ${item.totalPrice.toLocaleString('id-ID')}`

          return (
            <TableRow key={item.id}>
              <TableCell>
                <div className='flex flex-col gap-0.5'>
                  <span className='font-medium text-foreground'>{item.commodityName}</span>
                  <span className='text-meta text-muted-foreground'>Pembeli: {item.buyerName}</span>
                </div>
              </TableCell>

              <TableCell>
                <div className='flex flex-col gap-0.5'>
                  <span className='font-medium text-foreground'>{item.storeName}</span>
                  <span className='text-meta text-muted-foreground'>Petani: {item.farmerName}</span>
                </div>
              </TableCell>

              <TableCell>
                <div className='flex flex-col gap-0.5'>
                  <span className='font-mono font-medium text-foreground'>{formattedTotal}</span>
                  <span className='font-mono text-meta text-muted-foreground'>
                    {item.quantityKg} kg
                  </span>
                </div>
              </TableCell>

              <TableCell>
                <div className='flex flex-col gap-0.5'>
                  <span className='text-foreground'>{item.scheduleDate}</span>
                  <span className='font-mono text-meta text-muted-foreground'>
                    {item.scheduleSlot}
                  </span>
                </div>
              </TableCell>

              <TableCell>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              </TableCell>

              <TableCell>
                <div className='flex items-center gap-1.5'>
                  {item.hasDispute && (
                    <Badge variant='destructive' className='gap-1'>
                      <MessageSquareWarning className='h-3.5 w-3.5' />
                      Sengketa
                    </Badge>
                  )}
                  {item.hasAnomaly && (
                    <Badge variant='destructive' className='gap-1'>
                      <AlertTriangle className='h-3.5 w-3.5' />
                      Anomali
                    </Badge>
                  )}
                  {!item.hasDispute && !item.hasAnomaly && (
                    <span className='text-meta text-muted-foreground'>Normal</span>
                  )}
                </div>
              </TableCell>

              <TableCell className='text-right'>
                <Button
                  variant='outline'
                  size='sm'
                  className='min-h-11'
                  onClick={() => onSelectOrder(item)}
                >
                  <Eye data-icon='inline-start' />
                  Audit
                </Button>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
