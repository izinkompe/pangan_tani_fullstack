'use client'

import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, MessageSquareWarning } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFarmerOrderComplaints } from '@/hooks/api/use-farmer'
import { formatDate, formatWeightKg } from '@/lib/format'
import type { Complaint, ComplaintStatus, ComplaintType } from '@/types/api/complaints'
import { DashboardPageHeader } from './dashboard-page-header'
import { ComplaintClarificationCard } from './farmer/complaint-clarification-card'

const TYPE_LABELS: Record<ComplaintType, string> = {
  weight_discrepancy: 'Selisih Berat',
  quality_issue: 'Masalah Kualitas',
  pickup_failure: 'Kendala Pengambilan',
  cancellation_request: 'Permintaan Pembatalan',
  other: 'Lainnya',
}

const STATUS_LABELS: Record<ComplaintStatus, string> = {
  open: 'Terbuka',
  in_investigation: 'Dalam Investigasi',
  resolved: 'Selesai',
  closed: 'Ditutup',
}

export function filterFarmerComplaints(
  complaints: Complaint[],
  tab: 'all' | 'open' | 'resolved'
): Complaint[] {
  if (tab === 'open') {
    return complaints.filter((c) => c.status === 'open' || c.status === 'in_investigation')
  }
  if (tab === 'resolved') {
    return complaints.filter((c) => c.status === 'resolved' || c.status === 'closed')
  }
  return complaints
}

export function FarmerComplaintsView() {
  const { data: complaints = [], isLoading, error } = useFarmerOrderComplaints()
  const [tab, setTab] = useState<'all' | 'open' | 'resolved'>('all')
  const [notice, setNotice] = useState<string | null>(null)

  const openCount = useMemo(() => filterFarmerComplaints(complaints, 'open').length, [complaints])
  const resolvedCount = useMemo(
    () => filterFarmerComplaints(complaints, 'resolved').length,
    [complaints]
  )
  const visible = useMemo(() => filterFarmerComplaints(complaints, tab), [complaints, tab])

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Pusat Pengaduan & Klarifikasi'
        subtitle='Tinjau laporan pembeli, kirim bukti timbangan, dan pantau keputusan Admin.'
      />

      {notice && (
        <Alert role='status' aria-live='polite'>
          <CheckCircle2 aria-hidden='true' />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant='destructive'>
          <AlertCircle aria-hidden='true' />
          <AlertTitle>Gagal memuat daftar pengaduan</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Skeleton className='h-64 w-full' />
      ) : (
        <Tabs
          value={tab}
          onValueChange={(v) => setTab(v as typeof tab)}
          className='flex flex-col gap-4'
        >
          <TabsList className='scroll-strip max-w-full justify-start'>
            <TabsTrigger value='all'>Semua ({complaints.length})</TabsTrigger>
            <TabsTrigger value='open'>Perlu Klarifikasi ({openCount})</TabsTrigger>
            <TabsTrigger value='resolved'>Selesai ({resolvedCount})</TabsTrigger>
          </TabsList>

          <TabsContent value={tab} className='flex flex-col gap-4'>
            {visible.length === 0 ? (
              <Empty className='border border-border bg-card'>
                <EmptyHeader>
                  <EmptyMedia variant='icon'>
                    <MessageSquareWarning aria-hidden='true' />
                  </EmptyMedia>
                  <EmptyTitle>Tidak ada pengaduan pada kategori ini</EmptyTitle>
                  <EmptyDescription>
                    Laporan atau klarifikasi pesanan dari pembeli akan muncul di sini.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              visible.map((complaint) => {
                const commodityLabel = complaint.commodityName
                  ? complaint.orderQuantityKg
                    ? `${complaint.commodityName} (${formatWeightKg(complaint.orderQuantityKg)})`
                    : complaint.commodityName
                  : 'Pesanan Terkait'

                return (
                  <Card key={complaint.id}>
                    <CardHeader className='flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between'>
                      <div className='flex flex-col gap-1'>
                        <CardTitle className='text-base'>
                          {TYPE_LABELS[complaint.type]} · {commodityLabel}
                        </CardTitle>
                        <CardDescription>
                          Pelapor: {complaint.reporterName ?? 'Pembeli'} ·{' '}
                          {formatDate(complaint.createdAt)}
                        </CardDescription>
                      </div>
                      <Badge
                        variant={
                          complaint.status === 'open' || complaint.status === 'in_investigation'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {STATUS_LABELS[complaint.status]}
                      </Badge>
                    </CardHeader>
                    <CardContent>
                      <ComplaintClarificationCard complaint={complaint} onSuccess={setNotice} />
                    </CardContent>
                  </Card>
                )
              })
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
