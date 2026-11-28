'use client'

import { useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AlertCircle, Eye, Search } from 'lucide-react'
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
import { useAdminFarmers } from '@/hooks/api/use-admin'
import type { AdminFarmerItem, FarmerVerificationStatus } from '@/types/api/admin'
import { VerificationDocumentPreview } from './admin/verification-document-preview'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

type StatusFilter = 'all' | FarmerVerificationStatus

const STATUS_META: Record<
  FarmerVerificationStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending: { label: 'Menunggu', variant: 'secondary' },
  under_review: { label: 'Ditinjau', variant: 'outline' },
  revision_needed: { label: 'Perlu Revisi', variant: 'outline' },
  approved: { label: 'Terverifikasi', variant: 'default' },
  rejected: { label: 'Ditolak', variant: 'destructive' },
}

const PAGE_SIZE = 10

function parseInitialStatus(value: string | null): StatusFilter {
  if (
    value === 'pending' ||
    value === 'under_review' ||
    value === 'revision_needed' ||
    value === 'approved' ||
    value === 'rejected'
  ) {
    return value
  }
  return 'all'
}

export function AdminVerifikasiView() {
  const searchParams = useSearchParams()
  const { data: farmers = [], isLoading, isError } = useAdminFarmers()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseInitialStatus(searchParams.get('status'))
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [selectedFarmer, setSelectedFarmer] = useState<AdminFarmerItem | null>(null)

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return farmers.filter((item) => {
      if (statusFilter !== 'all' && item.verificationStatus !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        (item.organization?.toLowerCase().includes(q) ?? false) ||
        (item.areaName?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [farmers, searchQuery, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Verifikasi Petani'
        subtitle='Periksa identitas, dokumen kebun, dan catatan peninjauan per bagian'
        actions={
          <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center'>
            <InputGroup className='w-full sm:w-64'>
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                aria-label='Cari nama atau wilayah petani'
                placeholder='Cari nama, email, wilayah...'
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value)
                  setPage(1)
                }}
              />
            </InputGroup>
            <DashboardFilterSelect
              ariaLabel='Filter status verifikasi petani'
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val)
                setPage(1)
              }}
              options={[
                { value: 'all', label: `Semua status (${farmers.length})` },
                { value: 'pending', label: 'Menunggu' },
                { value: 'under_review', label: 'Sedang Ditinjau' },
                { value: 'revision_needed', label: 'Perlu Revisi' },
                { value: 'approved', label: 'Terverifikasi' },
                { value: 'rejected', label: 'Ditolak' },
              ]}
            />
          </div>
        }
      />

      {isError && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>Gagal memuat antrean verifikasi petani.</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Skeleton className='h-64 w-full' />
      ) : filtered.length === 0 ? (
        <Empty className='bg-card'>
          <EmptyHeader>
            <EmptyTitle>Tidak ada pengajuan verifikasi</EmptyTitle>
            <EmptyDescription>
              Tidak ada akun petani yang sesuai dengan filter atau kata kunci pencarian ini.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Antrean Pengajuan</CardTitle>
            <CardDescription>{filtered.length} akun ditemukan</CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-4'>
            <Table responsiveLayout='scroll' aria-label='Antrean verifikasi petani'>
              <TableHeader>
                <TableRow>
                  <TableHead>Petani / Usaha</TableHead>
                  <TableHead>Wilayah</TableHead>
                  <TableHead>Rekening</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='text-right'>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.map((farmer) => {
                  const statusMeta = STATUS_META[farmer.verificationStatus]
                  return (
                    <TableRow key={farmer.id}>
                      <TableCell>
                        <div className='flex flex-col gap-0.5'>
                          <span className='font-medium text-foreground'>
                            {farmer.organization || farmer.name}
                          </span>
                          <span className='text-meta text-muted-foreground'>{farmer.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>{farmer.areaName || '-'}</TableCell>
                      <TableCell className='font-mono text-meta'>
                        {farmer.bankName
                          ? `${farmer.bankName} ${farmer.maskedAccountNumber ?? ''}`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </TableCell>
                      <TableCell className='text-right'>
                        <Button
                          variant='outline'
                          size='sm'
                          className='min-h-11'
                          onClick={() => setSelectedFarmer(farmer)}
                        >
                          <Eye data-icon='inline-start' />
                          Tinjau berkas
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>

            {totalPages > 1 && (
              <div className='flex items-center justify-between gap-2 pt-2'>
                <span className='text-meta text-muted-foreground'>
                  Halaman {currentPage} dari {totalPages}
                </span>
                <div className='flex gap-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    className='min-h-11'
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant='outline'
                    size='sm'
                    className='min-h-11'
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <VerificationDocumentPreview
        key={selectedFarmer?.id ?? 'none'}
        farmer={selectedFarmer}
        open={selectedFarmer !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setSelectedFarmer(null)
        }}
      />
    </div>
  )
}
