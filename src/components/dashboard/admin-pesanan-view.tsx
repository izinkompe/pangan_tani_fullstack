'use client'

import { useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  ShoppingBasket,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminOrders } from '@/hooks/api/use-admin'
import type { AdminOrderItem } from '@/types/api/admin'
import type { OrderStatus } from '@/types/api/orders'
import { OrderMonitoringTable } from './admin/order-monitoring-table'
import { TransactionTimeline } from './admin/transaction-timeline'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

type StatusFilter = 'all' | OrderStatus

export function AdminPesananView() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [anomalyOnly, _setAnomalyOnly] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderItem | null>(null)

  const {
    data: orders = [],
    isLoading,
    isError,
  } = useAdminOrders({
    status: statusFilter,
    query: searchQuery,
    anomalyOnly,
  })

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return orders.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false
      }
      if (anomalyOnly && !item.hasDispute && !item.hasAnomaly) {
        return false
      }
      if (!q) return true
      return (
        item.commodityName.toLowerCase().includes(q) ||
        item.buyerName.toLowerCase().includes(q) ||
        item.farmerName.toLowerCase().includes(q) ||
        item.storeName.toLowerCase().includes(q)
      )
    })
  }, [orders, searchQuery, statusFilter, anomalyOnly])

  const activeCount = orders.filter(
    (o) => o.status === 'processing' || o.status === 'ready_for_pickup'
  ).length
  const readyCount = orders.filter((o) => o.status === 'ready_for_pickup').length
  const completedCount = orders.filter((o) => o.status === 'completed').length
  const attentionCount = orders.filter((o) => o.hasDispute || o.hasAnomaly).length

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Monitoring Pesanan'
        subtitle='Pantau alur transaksi panen, jadwal serah terima, dan kelancaran pesanan lintas pihak'
        actions={
          <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center'>
            <InputGroup className='w-full sm:w-64'>
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                aria-label='Cari pesanan komoditas, pembeli, petani, atau toko'
                placeholder='Cari komoditas, pihak...'
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </InputGroup>
            <DashboardFilterSelect
              ariaLabel='Filter status pesanan'
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={[
                { value: 'all', label: `Semua status (${orders.length})` },
                { value: 'processing', label: 'Diproses Petani' },
                { value: 'ready_for_pickup', label: `Siap Diambil (${readyCount})` },
                { value: 'completed', label: `Selesai (${completedCount})` },
                { value: 'pending_payment', label: 'Menunggu Bayar' },
                { value: 'disputed', label: 'Sengketa' },
                { value: 'cancelled', label: 'Dibatalkan' },
              ]}
            />
          </div>
        }
      />

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Pesanan Aktif</CardDescription>
            <ShoppingBasket className='text-primary' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {activeCount}
            </span>
            <p className='text-meta text-muted-foreground'>Dalam persiapan atau siap ambil</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Siap Diambil</CardDescription>
            <Clock className='text-muted-foreground' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {readyCount}
            </span>
            <p className='text-meta text-muted-foreground'>Menunggu jadwal serah terima</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Pesanan Selesai</CardDescription>
            <CheckCircle2 className='text-primary' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {completedCount}
            </span>
            <p className='text-meta text-muted-foreground'>Pangan berhasil tersalurkan</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Perlu Perhatian</CardDescription>
            <AlertTriangle className='text-destructive' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {attentionCount}
            </span>
            <p className='text-meta text-muted-foreground'>Sengketa atau anomali status</p>
          </CardContent>
        </Card>
      </div>

      {isError && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>Gagal memuat data monitoring pesanan komoditas.</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Skeleton className='h-64 w-full' />
      ) : filtered.length === 0 ? (
        <Empty className='bg-card'>
          <EmptyHeader>
            <EmptyTitle>Tidak ada pesanan</EmptyTitle>
            <EmptyDescription>
              Belum ada data pesanan yang cocok dengan filter atau kata kunci pencarian.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardDescription>{filtered.length} pesanan terdata di sistem</CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-4'>
            <OrderMonitoringTable
              orders={filtered}
              onSelectOrder={(order) => setSelectedOrder(order)}
            />
          </CardContent>
        </Card>
      )}

      <TransactionTimeline
        order={selectedOrder}
        open={selectedOrder !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedOrder(null)
        }}
      />
    </div>
  )
}
