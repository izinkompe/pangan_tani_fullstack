'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, PackagePlus, Pencil, Plus, Trash2, Wheat } from 'lucide-react'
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { useFarmerFarms } from '@/hooks/api/use-farmer-management'
import { useDeleteHarvestLot, useFarmerHarvestLots } from '@/hooks/api/use-harvest-lots'
import { formatDate, formatWeightKg } from '@/lib/format'
import type { HarvestLot } from '@/types/api/harvest-lots'
import { DashboardPageHeader } from './dashboard-page-header'
import { HarvestLotSheet } from './farmer/harvest-lot-sheet'
import { OFFER_CONDITION_OPTIONS } from './farmer/offer-form-sections'

const CONDITION_LABEL = new Map(
  OFFER_CONDITION_OPTIONS.map((option) => [option.value, option.label])
)

export function FarmerHarvestsView() {
  const { data: lots = [], isLoading, error } = useFarmerHarvestLots()
  const { data: farms = [] } = useFarmerFarms()
  const deleteLot = useDeleteHarvestLot()

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingLot, setEditingLot] = useState<HarvestLot | null>(null)
  const [deletingLot, setDeletingLot] = useState<HarvestLot | null>(null)

  const activeFarms = useMemo(() => farms.filter((farm) => farm.status === 'active'), [farms])

  const summary = useMemo(() => {
    return lots.reduce(
      (acc, lot) => ({
        totalKg: acc.totalKg + lot.totalHarvestedKg,
        allocatedKg: acc.allocatedKg + lot.allocatedKg,
        remainingKg: acc.remainingKg + lot.remainingKg,
      }),
      { totalKg: 0, allocatedKg: 0, remainingKg: 0 }
    )
  }, [lots])

  function handleCreate() {
    setEditingLot(null)
    setSheetOpen(true)
  }

  function handleEdit(lot: HarvestLot) {
    setEditingLot(lot)
    setSheetOpen(true)
  }

  async function handleConfirmDelete() {
    if (!deletingLot) return
    try {
      await deleteLot.mutateAsync(deletingLot.id)
      toast.success('Catatan panen berhasil dihapus')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus catatan panen')
    } finally {
      setDeletingLot(null)
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Catatan Panen'
        subtitle='Catat hasil panen per kebun lalu alokasikan sebagian atau seluruhnya ke penawaran.'
        actions={
          <Button type='button' onClick={handleCreate}>
            <Plus data-icon='inline-start' aria-hidden='true' />
            <span>Catat Panen</span>
          </Button>
        }
      />

      {error && (
        <Alert variant='destructive'>
          <AlertCircle aria-hidden='true' />
          <AlertTitle>Gagal memuat catatan panen</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className='flex flex-col gap-6'>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
            <Skeleton className='h-24 w-full' />
            <Skeleton className='h-24 w-full' />
            <Skeleton className='h-24 w-full' />
          </div>
          <Skeleton className='h-72 w-full' />
        </div>
      ) : (
        <>
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
            <Card className='min-w-0'>
              <CardHeader>
                <CardDescription>Total Panen</CardDescription>
                <CardTitle className='type-kpi font-mono tabular-nums'>
                  {formatWeightKg(summary.totalKg)}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className='min-w-0'>
              <CardHeader>
                <CardDescription>Sudah Dialokasikan</CardDescription>
                <CardTitle className='type-kpi font-mono tabular-nums'>
                  {formatWeightKg(summary.allocatedKg)}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className='min-w-0'>
              <CardHeader>
                <CardDescription>Sisa Siap Ditawarkan</CardDescription>
                <CardTitle className='type-kpi font-mono text-primary tabular-nums'>
                  {formatWeightKg(summary.remainingKg)}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          {lots.length === 0 ? (
            <Empty className='border border-border bg-card'>
              <EmptyHeader>
                <EmptyMedia variant='icon'>
                  <Wheat aria-hidden='true' />
                </EmptyMedia>
                <EmptyTitle>Belum ada catatan panen</EmptyTitle>
                <EmptyDescription>
                  Mulai catat hasil panen kebun Anda agar alokasi stok ke penawaran lebih rapi.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type='button' onClick={handleCreate}>
                  <Plus data-icon='inline-start' aria-hidden='true' />
                  <span>Catat Panen Pertama</span>
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className='rounded-xl border border-border bg-card'>
              <Table responsiveLayout='scroll' stickyRowHeader>
                <TableHeader>
                  <TableRow>
                    <TableHead scope='col'>Komoditas</TableHead>
                    <TableHead scope='col'>Kebun &amp; Tanggal</TableHead>
                    <TableHead scope='col'>Kondisi</TableHead>
                    <TableHead scope='col' className='text-end'>
                      Total
                    </TableHead>
                    <TableHead scope='col' className='text-end'>
                      Dialokasikan
                    </TableHead>
                    <TableHead scope='col' className='text-end'>
                      Sisa
                    </TableHead>
                    <TableHead scope='col' className='text-end'>
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lots.map((lot) => (
                    <TableRow key={lot.id}>
                      <TableHead scope='row' className='font-medium'>
                        <div className='flex flex-col gap-0.5'>
                          <span className='font-medium text-foreground'>{lot.commodityName}</span>
                          <span className='text-meta text-muted-foreground'>{lot.category}</span>
                        </div>
                      </TableHead>
                      <TableCell label='Kebun & Tanggal'>
                        <div className='flex flex-col gap-0.5'>
                          <span className='text-foreground'>
                            {lot.farmName ?? 'Kebun tidak dipilih'}
                          </span>
                          <span className='text-meta text-muted-foreground'>
                            {formatDate(lot.harvestDate)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell label='Kondisi'>
                        <Badge variant='outline'>
                          {CONDITION_LABEL.get(lot.condition) ?? lot.condition}
                        </Badge>
                      </TableCell>
                      <TableCell label='Total' nowrap className='text-end font-mono tabular-nums'>
                        {formatWeightKg(lot.totalHarvestedKg)}
                      </TableCell>
                      <TableCell
                        label='Dialokasikan'
                        nowrap
                        className='text-end font-mono tabular-nums'
                      >
                        {formatWeightKg(lot.allocatedKg)}
                      </TableCell>
                      <TableCell
                        label='Sisa'
                        nowrap
                        className='text-end font-mono font-semibold text-primary tabular-nums'
                      >
                        {formatWeightKg(lot.remainingKg)}
                      </TableCell>
                      <TableCell label='Aksi' className='text-end'>
                        <div className='flex justify-end gap-1.5'>
                          {lot.remainingKg > 0 && (
                            <Button
                              size='sm'
                              variant='outline'
                              nativeButton={false}
                              render={
                                <Link
                                  href={`/dashboard/penawaran/baru?lotId=${encodeURIComponent(lot.id)}`}
                                />
                              }
                            >
                              <PackagePlus data-icon='inline-start' aria-hidden='true' />
                              <span>Buat Penawaran</span>
                            </Button>
                          )}
                          <Button
                            type='button'
                            size='icon-sm'
                            variant='outline'
                            aria-label={`Edit ${lot.commodityName}`}
                            title='Edit'
                            onClick={() => handleEdit(lot)}
                          >
                            <Pencil aria-hidden='true' />
                          </Button>
                          <Button
                            type='button'
                            size='icon-sm'
                            variant='outline'
                            aria-label={`Hapus ${lot.commodityName}`}
                            title='Hapus'
                            disabled={lot.allocatedKg > 0 || deleteLot.isPending}
                            onClick={() => setDeletingLot(lot)}
                          >
                            <Trash2 aria-hidden='true' />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}

      <HarvestLotSheet
        open={sheetOpen}
        lot={editingLot}
        activeFarms={activeFarms}
        onOpenChange={setSheetOpen}
      />

      <AlertDialog
        open={Boolean(deletingLot)}
        onOpenChange={(open) => {
          if (!open) setDeletingLot(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus catatan panen?</AlertDialogTitle>
            <AlertDialogDescription>
              Catatan panen {deletingLot?.commodityName} akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction variant='destructive' onClick={handleConfirmDelete}>
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
