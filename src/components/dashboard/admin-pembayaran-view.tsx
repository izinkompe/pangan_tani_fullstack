'use client'

import { useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, Search } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminPayments } from '@/hooks/api/use-admin'
import type { AdminPaymentItem, PaymentAttemptStatus } from '@/types/api/admin'
import { PaymentMonitoringTable } from './admin/payment-monitoring-table'
import { ReconciliationDrawer } from './admin/reconciliation-drawer'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

type StatusFilter = 'all' | PaymentAttemptStatus

export function AdminPembayaranView() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentItem | null>(null)

  const {
    data: payments = [],
    isLoading,
    isError,
  } = useAdminPayments({
    status: statusFilter,
    query: searchQuery,
  })

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return payments.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        item.commodityName.toLowerCase().includes(q) ||
        item.buyerName.toLowerCase().includes(q) ||
        item.storeName.toLowerCase().includes(q) ||
        (item.method?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [payments, searchQuery, statusFilter])

  const paidCount = payments.filter((p) => p.status === 'paid').length
  const anomalyCount = payments.filter((p) => p.isAnomaly || p.status === 'anomaly').length
  const pendingCount = payments.filter((p) => p.status === 'pending').length

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Monitoring Pembayaran'
        subtitle='Pantau status gateway Midtrans, audit transaksi, dan lakukan rekonsiliasi server'
        actions={
          <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center'>
            <InputGroup className='w-full sm:w-64'>
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                aria-label='Cari transaksi pembayaran'
                placeholder='Cari komoditas, pembeli, toko...'
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </InputGroup>
            <DashboardFilterSelect
              ariaLabel='Filter status transaksi pembayaran'
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={[
                { value: 'all', label: `Semua status (${payments.length})` },
                { value: 'paid', label: `Terbayar (${paidCount})` },
                { value: 'pending', label: `Menunggu (${pendingCount})` },
                { value: 'anomaly', label: `Anomali (${anomalyCount})` },
                { value: 'expired', label: 'Kedaluwarsa' },
                { value: 'failed', label: 'Gagal' },
                { value: 'refunded', label: 'Dikembalikan' },
              ]}
            />
          </div>
        }
      />

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Terbayar Sah</CardDescription>
            <CheckCircle2 className='text-primary' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {paidCount}
            </span>
            <p className='text-meta text-muted-foreground'>Transaksi terverifikasi gateway</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Menunggu Pembayaran</CardDescription>
            <Clock className='text-muted-foreground' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {pendingCount}
            </span>
            <p className='text-meta text-muted-foreground'>Menunggu batas waktu Snap</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Perlu Rekonsiliasi</CardDescription>
            <AlertTriangle className='text-destructive' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {anomalyCount}
            </span>
            <p className='text-meta text-muted-foreground'>Terdeteksi anomali atau selisih</p>
          </CardContent>
        </Card>
      </div>

      {isError && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>Gagal memuat data monitoring transaksi pembayaran.</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Skeleton className='h-64 w-full' />
      ) : filtered.length === 0 ? (
        <Empty className='bg-card'>
          <EmptyHeader>
            <EmptyTitle>Tidak ada transaksi</EmptyTitle>
            <EmptyDescription>
              Belum ada transaksi pembayaran yang cocok dengan filter atau kata kunci ini.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Transaksi Midtrans</CardTitle>
            <CardDescription>{filtered.length} transaksi tercatat</CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-4'>
            <PaymentMonitoringTable
              payments={filtered}
              onSelectPayment={(payment) => setSelectedPayment(payment)}
            />
          </CardContent>
        </Card>
      )}

      <ReconciliationDrawer
        payment={selectedPayment}
        open={selectedPayment !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedPayment(null)
        }}
      />
    </div>
  )
}
