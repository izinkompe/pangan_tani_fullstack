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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

  if (isLoading) {
    return (
      <div className='space-y-6'>
        <Skeleton className='h-10 w-64' />
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
          <Skeleton className='h-24 w-full' />
          <Skeleton className='h-24 w-full' />
          <Skeleton className='h-24 w-full' />
        </div>
        <Skeleton className='h-72 w-full' />
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant='destructive'>
        <AlertCircle className='size-4' />
        <AlertTitle>Gagal memuat catatan panen</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <h1 className='text-2xl font-bold tracking-normal'>Catatan Panen</h1>
          <p className='text-sm text-muted-foreground'>
            Catat hasil panen per kebun lalu alokasikan sebagian atau seluruhnya ke penawaran.
          </p>
        </div>
        <Button onClick={handleCreate} className='min-h-11 gap-2 self-start sm:self-auto'>
          <Plus className='size-4' />
          Catat Panen
        </Button>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-muted-foreground'>Total Panen</CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-2xl font-bold'>{formatWeightKg(summary.totalKg)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-muted-foreground'>
              Sudah Dialokasikan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-2xl font-bold'>{formatWeightKg(summary.allocatedKg)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-sm font-medium text-muted-foreground'>
              Sisa Siap Ditawarkan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className='text-2xl font-bold text-primary'>{formatWeightKg(summary.remainingKg)}</p>
          </CardContent>
        </Card>
      </div>

      {lots.length === 0 ? (
        <Card>
          <CardContent className='flex flex-col items-center gap-3 py-12 text-center'>
            <Wheat className='size-10 text-muted-foreground' />
            <div className='space-y-1'>
              <p className='font-semibold'>Belum ada catatan panen</p>
              <p className='text-sm text-muted-foreground'>
                Mulai catat hasil panen kebun Anda agar alokasi stok ke penawaran lebih rapi.
              </p>
            </div>
            <Button onClick={handleCreate} className='mt-2 min-h-11 gap-2'>
              <Plus className='size-4' />
              Catat Panen Pertama
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className='p-0'>
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Komoditas</TableHead>
                    <TableHead>Kebun &amp; Tanggal</TableHead>
                    <TableHead>Kondisi</TableHead>
                    <TableHead className='text-right'>Total</TableHead>
                    <TableHead className='text-right'>Dialokasikan</TableHead>
                    <TableHead className='text-right'>Sisa</TableHead>
                    <TableHead className='text-right'>Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lots.map((lot) => (
                    <TableRow key={lot.id}>
                      <TableCell>
                        <div className='font-medium'>{lot.commodityName}</div>
                        <div className='text-sm text-muted-foreground'>{lot.category}</div>
                      </TableCell>
                      <TableCell>
                        <div className='text-sm'>{lot.farmName ?? 'Kebun tidak dipilih'}</div>
                        <div className='text-sm text-muted-foreground'>
                          {formatDate(lot.harvestDate)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline'>
                          {CONDITION_LABEL.get(lot.condition) ?? lot.condition}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-right font-medium'>
                        {formatWeightKg(lot.totalHarvestedKg)}
                      </TableCell>
                      <TableCell className='text-right'>
                        {formatWeightKg(lot.allocatedKg)}
                      </TableCell>
                      <TableCell className='text-right font-semibold text-primary'>
                        {formatWeightKg(lot.remainingKg)}
                      </TableCell>
                      <TableCell className='text-right'>
                        <div className='flex justify-end gap-2'>
                          {lot.remainingKg > 0 && (
                            <Button
                              size='sm'
                              variant='outline'
                              render={
                                <Link
                                  href={`/dashboard/penawaran/baru?lotId=${encodeURIComponent(lot.id)}`}
                                />
                              }
                            >
                              <PackagePlus className='mr-1.5 size-4' />
                              Buat Penawaran
                            </Button>
                          )}
                          <Button
                            size='icon-sm'
                            variant='ghost'
                            aria-label={`Edit ${lot.commodityName}`}
                            onClick={() => handleEdit(lot)}
                          >
                            <Pencil className='size-4' />
                          </Button>
                          <Button
                            size='icon-sm'
                            variant='ghost'
                            aria-label={`Hapus ${lot.commodityName}`}
                            disabled={lot.allocatedKg > 0 || deleteLot.isPending}
                            onClick={() => setDeletingLot(lot)}
                          >
                            <Trash2 className='size-4' />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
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
            <AlertDialogAction onClick={handleConfirmDelete}>Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
