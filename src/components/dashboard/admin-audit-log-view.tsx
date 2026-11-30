'use client'

import { useState } from 'react'
import { AlertCircle, Eye } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAdminAuditLogs } from '@/hooks/api/use-admin'
import type { AdminAuditLogItem } from '@/types/api/admin'
import { AuditLogDetailDialog } from './admin/audit-log-detail-dialog'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

const ACTION_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua Aksi' },
  { value: 'farmer_verified', label: 'Verifikasi Petani' },
  { value: 'offer_status_updated', label: 'Moderasi Penawaran' },
  { value: 'complaint_status_updated', label: 'Resolusi Pengaduan' },
  { value: 'refund_created', label: 'Pengajuan Refund' },
  { value: 'refund_confirmed', label: 'Konfirmasi Refund' },
  { value: 'payment_reconciled', label: 'Rekonsiliasi Pembayaran' },
  { value: 'user_role_updated', label: 'Perubahan Peran Pengguna' },
] as const

const TARGET_TYPE_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua Tipe Target' },
  { value: 'farmer', label: 'Petani' },
  { value: 'offer', label: 'Penawaran' },
  { value: 'order', label: 'Pesanan' },
  { value: 'complaint', label: 'Pengaduan' },
  { value: 'refund', label: 'Refund' },
  { value: 'payment', label: 'Pembayaran' },
  { value: 'user', label: 'Pengguna' },
] as const

export function AdminAuditLogView() {
  const [actionFilter, setActionFilter] = useState<string>('all')
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>('all')
  const [selectedLog, setSelectedLog] = useState<AdminAuditLogItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const { data, isLoading, isError } = useAdminAuditLogs({
    action: actionFilter !== 'all' ? actionFilter : undefined,
    targetType: targetTypeFilter !== 'all' ? targetTypeFilter : undefined,
    limit: 50,
  })

  function handleOpenDetail(item: AdminAuditLogItem) {
    setSelectedLog(item)
    setDialogOpen(true)
  }

  const items = data?.items ?? []
  const total = data?.total ?? 0

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Log Audit Sistem'
        subtitle='Jejak audit kepatuhan, rekaman perubahan wewenang, dan investigasi integritas platform'
      />

      <Card>
        <CardHeader>
          <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <CardTitle>Aktivitas & Perubahan Status Terverifikasi</CardTitle>
              <CardDescription>
                Total {total} catatan audit tersimpan di basis data kepatuhan
              </CardDescription>
            </div>

            <div className='flex flex-wrap items-center gap-3'>
              <DashboardFilterSelect
                ariaLabel='Filter tipe aksi'
                value={actionFilter}
                onValueChange={setActionFilter}
                options={ACTION_FILTER_OPTIONS}
                className='min-h-11 w-full sm:w-52'
              />
              <DashboardFilterSelect
                ariaLabel='Filter tipe target'
                value={targetTypeFilter}
                onValueChange={setTargetTypeFilter}
                options={TARGET_TYPE_FILTER_OPTIONS}
                className='min-h-11 w-full sm:w-44'
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {isError && (
            <Alert variant='destructive' className='mb-4'>
              <AlertCircle />
              <AlertDescription>Gagal memuat catatan log audit.</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <Skeleton className='h-64 w-full' />
          ) : items.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Tidak ada catatan audit</EmptyTitle>
                <EmptyDescription>
                  Belum ada aktivitas yang sesuai dengan kombinasi filter yang dipilih.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className='rounded-lg border border-border'>
              <Table responsiveLayout='scroll' aria-label='Daftar rekaman log audit'>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu Kejadian</TableHead>
                    <TableHead>Aktor Pelaksana</TableHead>
                    <TableHead>Tindakan (Action)</TableHead>
                    <TableHead>Tipe & ID Target</TableHead>
                    <TableHead className='text-right'>Inspeksi Diff</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className='text-meta text-muted-foreground'>
                        {new Date(log.createdAt).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </TableCell>

                      <TableCell>
                        <div className='flex flex-col gap-0.5'>
                          <span className='font-medium text-foreground'>{log.actorName}</span>
                          <span className='text-meta text-muted-foreground'>{log.actorEmail}</span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant='outline'>{log.action}</Badge>
                      </TableCell>

                      <TableCell>
                        <div className='flex flex-col gap-0.5 text-meta'>
                          <span className='font-medium text-foreground'>{log.targetType}</span>
                          <span className='font-mono text-muted-foreground'>
                            {log.targetId.slice(0, 8)}...
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className='text-right'>
                        <Button
                          variant='outline'
                          className='min-h-11'
                          onClick={() => handleOpenDetail(log)}
                        >
                          <Eye data-icon='inline-start' />
                          Lihat Diff
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AuditLogDetailDialog item={selectedLog} open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}
