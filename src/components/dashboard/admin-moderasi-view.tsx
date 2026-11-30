'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ExternalLink, Lock, Search, Unlock } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { useAdminOffers, useModerateAdminOffer } from '@/hooks/api/use-admin'
import type { AdminOfferModerationItem } from '@/types/api/admin'
import type { OfferStatus } from '@/types/api/offers'
import { DashboardFilterSelect } from './dashboard-filter-select'
import { DashboardPageHeader } from './dashboard-page-header'

const STATUS_LABELS: Record<
  OfferStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  active: { label: 'Aktif', variant: 'default' },
  draft: { label: 'Draf', variant: 'secondary' },
  sold_out: { label: 'Habis', variant: 'secondary' },
  closed: { label: 'Ditutup Admin', variant: 'destructive' },
  expired: { label: 'Kedaluwarsa', variant: 'outline' },
}

export function AdminModerasiView() {
  const { data: offers = [], isLoading, isError } = useAdminOffers()
  const moderateOffer = useModerateAdminOffer()

  const [statusFilter, setStatusFilter] = useState<'all' | OfferStatus>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [targetOffer, setTargetOffer] = useState<AdminOfferModerationItem | null>(null)
  const [targetAction, setTargetAction] = useState<'active' | 'closed'>('closed')
  const [closeReason, setCloseReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return offers.filter((offer) => {
      if (statusFilter !== 'all' && offer.status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        offer.commodityName.toLowerCase().includes(q) ||
        offer.farmerName.toLowerCase().includes(q) ||
        offer.pickupAddressArea.toLowerCase().includes(q) ||
        offer.category.toLowerCase().includes(q)
      )
    })
  }, [offers, searchQuery, statusFilter])

  function handleOpenModeration(offer: AdminOfferModerationItem, newStatus: 'active' | 'closed') {
    setTargetOffer(offer)
    setTargetAction(newStatus)
    setCloseReason('')
    setReasonError(null)
  }

  async function handleConfirmModeration() {
    if (!targetOffer) return

    if (targetAction === 'closed') {
      if (!closeReason.trim() || closeReason.trim().length < 10) {
        setReasonError('Alasan penutupan penawaran wajib diisi minimal 10 karakter.')
        return
      }
    }

    try {
      await moderateOffer.mutateAsync({
        offerId: targetOffer.id,
        status: targetAction,
        reason: targetAction === 'closed' ? closeReason.trim() : undefined,
      })
      toast.success(
        targetAction === 'closed' ? 'Penawaran Berhasil Ditutup' : 'Penawaran Berhasil Diaktifkan',
        `Penawaran ${targetOffer.commodityName} oleh ${targetOffer.farmerName} telah diperbarui.`
      )
      setTargetOffer(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memoderasi penawaran.'
      toast.error('Gagal Moderasi', message)
    }
  }

  const activeCount = offers.filter((o) => o.status === 'active').length
  const closedCount = offers.filter((o) => o.status === 'closed').length

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Moderasi Penawaran'
        subtitle='Tinjau penawaran komoditas panen, periksa kepatuhan harga, dan terapkan kebijakan moderasi'
        actions={
          <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center'>
            <InputGroup className='w-full sm:w-64'>
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                aria-label='Cari komoditas atau nama petani'
                placeholder='Cari komoditas, petani...'
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </InputGroup>
            <DashboardFilterSelect
              ariaLabel='Filter status penawaran'
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={[
                { value: 'all', label: `Semua status (${offers.length})` },
                { value: 'active', label: `Aktif (${activeCount})` },
                { value: 'closed', label: `Ditutup Admin (${closedCount})` },
                { value: 'sold_out', label: 'Habis Terjual' },
                { value: 'draft', label: 'Draf' },
              ]}
            />
          </div>
        }
      />

      {isError && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>Gagal memuat daftar penawaran untuk moderasi.</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Skeleton className='h-64 w-full' />
      ) : filtered.length === 0 ? (
        <Empty className='bg-card'>
          <EmptyHeader>
            <EmptyTitle>Tidak ada penawaran</EmptyTitle>
            <EmptyDescription>
              Tidak ditemukan penawaran komoditas yang cocok dengan filter atau kata kunci.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Penawaran Petani</CardTitle>
            <CardDescription>{filtered.length} penawaran tercatat</CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-4'>
            <Table responsiveLayout='scroll' aria-label='Daftar moderasi penawaran petani'>
              <TableHeader>
                <TableRow>
                  <TableHead>Komoditas & Wilayah</TableHead>
                  <TableHead>Nama Petani</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Harga & Stok</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='text-right'>Aksi Moderasi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((offer) => {
                  const statusMeta = STATUS_LABELS[offer.status]
                  const formattedPrice = `Rp ${offer.pricePerKg.toLocaleString('id-ID')}/kg`

                  return (
                    <TableRow key={offer.id}>
                      <TableCell>
                        <div className='flex flex-col gap-0.5'>
                          <span className='font-medium text-foreground'>{offer.commodityName}</span>
                          <span className='text-meta text-muted-foreground'>
                            {offer.pickupAddressArea}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className='font-medium text-foreground'>{offer.farmerName}</span>
                      </TableCell>

                      <TableCell>
                        <Badge variant='outline'>{offer.category}</Badge>
                      </TableCell>

                      <TableCell>
                        <div className='flex flex-col gap-0.5'>
                          <span className='font-mono font-medium text-foreground'>
                            {formattedPrice}
                          </span>
                          <span className='font-mono text-meta text-muted-foreground'>
                            Sisa: {offer.availableStockKg} kg · Terjual: {offer.soldStockKg} kg
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </TableCell>

                      <TableCell className='text-right'>
                        <div className='flex items-center justify-end gap-2'>
                          <Button
                            variant='outline'
                            size='sm'
                            className='min-h-11'
                            nativeButton={false}
                            render={<Link href={`/pasar/penawaran/${offer.id}`} />}
                          >
                            <ExternalLink data-icon='inline-start' />
                            Pasar
                          </Button>

                          {offer.status === 'active' && (
                            <Button
                              variant='destructive'
                              size='sm'
                              className='min-h-11'
                              disabled={moderateOffer.isPending}
                              onClick={() => handleOpenModeration(offer, 'closed')}
                            >
                              <Lock data-icon='inline-start' />
                              Tutup
                            </Button>
                          )}

                          {offer.status === 'closed' && (
                            <Button
                              variant='default'
                              size='sm'
                              className='min-h-11'
                              disabled={moderateOffer.isPending}
                              onClick={() => handleOpenModeration(offer, 'active')}
                            >
                              <Unlock data-icon='inline-start' />
                              Buka
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <AlertDialog
        open={targetOffer !== null}
        onOpenChange={(open) => {
          if (!open) {
            setTargetOffer(null)
            setReasonError(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {targetAction === 'closed'
                ? `Tutup Penawaran ${targetOffer?.commodityName ?? ''}?`
                : `Aktifkan Kembali Penawaran ${targetOffer?.commodityName ?? ''}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {targetAction === 'closed'
                ? `Penawaran milik ${targetOffer?.farmerName ?? ''} akan dinonaktifkan dari Pasar Panen. Petani akan menerima notifikasi resmi. Masukkan alasan penutupan sesuai kebijakan operasional.`
                : `Penawaran milik ${targetOffer?.farmerName ?? ''} akan diaktifkan kembali dan dapat dipesan oleh pembeli di Pasar Panen.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {targetAction === 'closed' && (
            <div className='flex flex-col gap-2 py-2'>
              <label htmlFor='close-reason-input' className='text-sm font-medium text-foreground'>
                Alasan Penutupan (Wajib, min. 10 karakter)
              </label>
              <Input
                id='close-reason-input'
                className='min-h-11'
                placeholder='Contoh: Harga komoditas di luar batas wajar / deskripsi tidak sesuai'
                value={closeReason}
                onChange={(event) => {
                  setCloseReason(event.target.value)
                  if (reasonError) setReasonError(null)
                }}
              />
              {reasonError && <p className='text-meta text-destructive'>{reasonError}</p>}
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={moderateOffer.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction disabled={moderateOffer.isPending} onClick={handleConfirmModeration}>
              {moderateOffer.isPending && <Spinner data-icon='inline-start' />}
              {targetAction === 'closed' ? 'Konfirmasi Penutupan' : 'Konfirmasi Buka Penawaran'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
