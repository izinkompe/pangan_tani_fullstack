'use client'

import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock, Eye, RefreshCw, Search } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAdminComplaints } from '@/hooks/api/use-admin'
import type { AdminComplaintItem, ComplaintStatus, ComplaintType } from '@/types/api/admin'
import { ComplaintTimeline } from './admin/complaint-timeline'
import { RefundManagement } from './admin/refund-management'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

const COMPLAINT_TYPE_LABELS: Record<ComplaintType, string> = {
  weight_discrepancy: 'Selisih Berat',
  quality_issue: 'Kualitas Tidak Sesuai',
  pickup_failure: 'Kendala Titik Ambil',
  cancellation_request: 'Permintaan Batal',
  other: 'Lainnya',
}

const COMPLAINT_STATUS_LABELS: Record<
  ComplaintStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  open: { label: 'Terbuka', variant: 'destructive' },
  in_investigation: { label: 'Dalam Investigasi', variant: 'secondary' },
  resolved: { label: 'Diselesaikan', variant: 'default' },
  closed: { label: 'Ditutup', variant: 'outline' },
}

export function AdminPengaduanView() {
  const [activeTab, setActiveTab] = useState<'complaints' | 'refunds'>('complaints')
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all')
  const [typeFilter, setTypeFilter] = useState<'all' | ComplaintType>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedComplaint, setSelectedComplaint] = useState<AdminComplaintItem | null>(null)

  const {
    data: complaints = [],
    isLoading,
    isError,
  } = useAdminComplaints({
    status: statusFilter,
    type: typeFilter !== 'all' ? typeFilter : undefined,
    query: searchQuery,
  })

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return complaints.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false
      }
      if (typeFilter !== 'all' && item.type !== typeFilter) {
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
  }, [complaints, searchQuery, statusFilter, typeFilter])

  const openCount = complaints.filter((c) => c.status === 'open').length
  const investigatingCount = complaints.filter((c) => c.status === 'in_investigation').length
  const refundRequiredCount = complaints.filter((c) => c.requiresRefund).length
  const resolvedCount = complaints.filter(
    (c) => c.status === 'resolved' || c.status === 'closed'
  ).length

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Pusat Pengaduan & Sengketa'
        subtitle='Investigasi kendala serah terima komoditas panen, fasilitasi klarifikasi, dan kelola refund terverifikasi'
      />

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Pengaduan Terbuka</CardDescription>
            <AlertCircle className='text-destructive' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {openCount}
            </span>
            <p className='text-meta text-muted-foreground'>Menunggu tinjauan awal</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Dalam Investigasi</CardDescription>
            <Clock className='text-muted-foreground' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {investigatingCount}
            </span>
            <p className='text-meta text-muted-foreground'>Fasilitasi klarifikasi pihak</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Mewajibkan Refund</CardDescription>
            <RefreshCw className='text-primary' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {refundRequiredCount}
            </span>
            <p className='text-meta text-muted-foreground'>Selisih berat atau pembatalan</p>
          </CardContent>
        </Card>

        <Card size='sm'>
          <CardHeader className='flex flex-row items-center justify-between pb-1'>
            <CardDescription>Kasus Selesai</CardDescription>
            <CheckCircle2 className='text-primary' />
          </CardHeader>
          <CardContent>
            <span className='font-mono text-2xl font-semibold tabular-nums text-foreground'>
              {resolvedCount}
            </span>
            <p className='text-meta text-muted-foreground'>Pengaduan tuntas & ditutup</p>
          </CardContent>
        </Card>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'complaints' | 'refunds')}
      >
        <TabsList className='w-full sm:w-auto'>
          <TabsTrigger value='complaints' className='min-h-11 flex-1 sm:flex-none'>
            Daftar Pengaduan ({complaints.length})
          </TabsTrigger>
          <TabsTrigger value='refunds' className='min-h-11 flex-1 sm:flex-none'>
            Manajemen Refund
          </TabsTrigger>
        </TabsList>

        <TabsContent value='complaints' className='mt-4 flex flex-col gap-4'>
          <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
            <InputGroup className='w-full sm:w-72'>
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                aria-label='Cari pengaduan komoditas atau nama pelapor'
                placeholder='Cari komoditas, pembeli, toko...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </InputGroup>

            <div className='flex flex-wrap items-center gap-2'>
              <DashboardFilterSelect
                ariaLabel='Filter tipe kendala pengaduan'
                value={typeFilter}
                onValueChange={(val) => setTypeFilter(val as 'all' | ComplaintType)}
                options={[
                  { value: 'all', label: 'Semua tipe kendala' },
                  { value: 'weight_discrepancy', label: 'Selisih Berat' },
                  { value: 'quality_issue', label: 'Kualitas Tidak Sesuai' },
                  { value: 'pickup_failure', label: 'Kendala Titik Ambil' },
                  { value: 'cancellation_request', label: 'Permintaan Batal' },
                ]}
              />

              <DashboardFilterSelect
                ariaLabel='Filter status pengaduan'
                value={statusFilter}
                onValueChange={(val) => setStatusFilter(val as 'all' | ComplaintStatus)}
                options={[
                  { value: 'all', label: 'Semua status' },
                  { value: 'open', label: 'Terbuka' },
                  { value: 'in_investigation', label: 'Dalam Investigasi' },
                  { value: 'resolved', label: 'Diselesaikan' },
                  { value: 'closed', label: 'Ditutup' },
                ]}
              />
            </div>
          </div>

          {isError && (
            <Alert variant='destructive'>
              <AlertCircle />
              <AlertDescription>Gagal memuat daftar pengaduan pelanggan.</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <Skeleton className='h-64 w-full' />
          ) : filtered.length === 0 ? (
            <Empty className='bg-card'>
              <EmptyHeader>
                <EmptyTitle>Tidak ada pengaduan</EmptyTitle>
                <EmptyDescription>
                  Tidak ditemukan berkas pengaduan yang cocok dengan filter atau kata kunci ini.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Berkas Pengaduan Transaksi</CardTitle>
                <CardDescription>{filtered.length} kasus tercatat</CardDescription>
              </CardHeader>
              <CardContent>
                <Table responsiveLayout='scroll' aria-label='Daftar pengaduan transaksi'>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Komoditas & Pelapor</TableHead>
                      <TableHead>Petani & Toko</TableHead>
                      <TableHead>Tipe Kendala</TableHead>
                      <TableHead>Selisih Berat / Est. Refund</TableHead>
                      <TableHead>Status Kasus</TableHead>
                      <TableHead>Status Refund</TableHead>
                      <TableHead className='text-right'>Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((item) => {
                      const typeLabel = COMPLAINT_TYPE_LABELS[item.type] ?? item.type
                      const statusMeta = COMPLAINT_STATUS_LABELS[item.status]

                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className='flex flex-col gap-0.5'>
                              <span className='font-medium text-foreground'>
                                {item.commodityName}
                              </span>
                              <span className='text-meta text-muted-foreground'>
                                Pelapor: {item.buyerName}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <div className='flex flex-col gap-0.5'>
                              <span className='font-medium text-foreground'>{item.storeName}</span>
                              <span className='text-meta text-muted-foreground'>
                                Petani: {item.farmerName}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <Badge variant='outline'>{typeLabel}</Badge>
                          </TableCell>

                          <TableCell>
                            {item.weightDifferenceKg && item.weightDifferenceKg > 0 ? (
                              <div className='flex flex-col gap-0.5'>
                                <span className='font-mono text-sm font-semibold text-destructive'>
                                  -{item.weightDifferenceKg} kg
                                </span>
                                <span className='font-mono text-meta text-muted-foreground'>
                                  Est. Rp {item.estimatedRefundAmount?.toLocaleString('id-ID')}
                                </span>
                              </div>
                            ) : (
                              <span className='text-meta text-muted-foreground'>
                                Sesuai timbang
                              </span>
                            )}
                          </TableCell>

                          <TableCell>
                            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          </TableCell>

                          <TableCell>
                            {item.refundStatus ? (
                              <Badge
                                variant={
                                  item.refundStatus === 'completed' ? 'default' : 'secondary'
                                }
                              >
                                {item.refundStatus === 'completed'
                                  ? 'Refund Selesai'
                                  : 'Refund Pending'}
                              </Badge>
                            ) : item.requiresRefund ? (
                              <Badge variant='destructive'>Perlu Refund</Badge>
                            ) : (
                              <span className='text-meta text-muted-foreground'>Tidak ada</span>
                            )}
                          </TableCell>

                          <TableCell className='text-right'>
                            <Button
                              variant='outline'
                              size='sm'
                              className='min-h-11'
                              onClick={() => setSelectedComplaint(item)}
                            >
                              <Eye data-icon='inline-start' />
                              Investigasi
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value='refunds' className='mt-4'>
          <RefundManagement />
        </TabsContent>
      </Tabs>

      <ComplaintTimeline
        complaint={selectedComplaint}
        open={selectedComplaint !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedComplaint(null)
        }}
      />
    </div>
  )
}
