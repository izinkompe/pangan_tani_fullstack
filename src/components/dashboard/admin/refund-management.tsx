'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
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
import { useAdminRefunds, useConfirmAdminRefund } from '@/hooks/api/use-admin'
import type { AdminRefundItem, RefundStatus } from '@/types/api/admin'

const REFUND_STATUS_META: Record<
  RefundStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  pending: { label: 'Menunggu Transfer', variant: 'secondary' },
  processing: { label: 'Sedang Diproses', variant: 'secondary' },
  completed: { label: 'Selesai Dikirim', variant: 'default' },
  failed: { label: 'Gagal', variant: 'destructive' },
}

export function RefundManagement() {
  const { data: refunds = [], isLoading } = useAdminRefunds()
  const confirmRefund = useConfirmAdminRefund()

  const [selectedRefund, setSelectedRefund] = useState<AdminRefundItem | null>(null)
  const [confirmNote, setConfirmNote] = useState('')

  async function handleConfirm() {
    if (!selectedRefund) return
    try {
      await confirmRefund.mutateAsync({
        refundId: selectedRefund.id,
        note: confirmNote.trim() || undefined,
      })
      toast.success(
        'Refund Dikonfirmasi',
        `Pengembalian dana sebesar Rp ${selectedRefund.amountIdr.toLocaleString('id-ID')} kepada ${selectedRefund.buyerName} berhasil diselesaikan.`
      )
      setSelectedRefund(null)
      setConfirmNote('')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengonfirmasi refund.'
      toast.error('Gagal Konfirmasi', message)
    }
  }

  return (
    <div className='flex flex-col gap-4'>
      <Card>
        <CardHeader>
          <CardTitle>Riwayat & Antrean Pengembalian Dana (Refund)</CardTitle>
          <CardDescription>
            Audit seluruh transaksi refund komoditas hasil investigasi pengaduan
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className='h-48 w-full' />
          ) : refunds.length === 0 ? (
            <Empty className='bg-card'>
              <EmptyHeader>
                <EmptyTitle>Belum ada refund</EmptyTitle>
                <EmptyDescription>
                  Belum ada catatan transaksi pengembalian dana yang dibuat.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table responsiveLayout='scroll' aria-label='Daftar transaksi refund'>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode Referensi</TableHead>
                  <TableHead>Komoditas & Pembeli</TableHead>
                  <TableHead>Nominal</TableHead>
                  <TableHead>Metode</TableHead>
                  <TableHead>Alasan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className='text-right'>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {refunds.map((ref) => {
                  const meta = REFUND_STATUS_META[ref.status]
                  const formattedAmount = `Rp ${ref.amountIdr.toLocaleString('id-ID')}`

                  return (
                    <TableRow key={ref.id}>
                      <TableCell className='font-mono text-meta font-medium text-foreground'>
                        {ref.referenceCode}
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-col gap-0.5'>
                          <span className='font-medium text-foreground'>{ref.commodityName}</span>
                          <span className='text-meta text-muted-foreground'>
                            Penerima: {ref.buyerName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className='font-mono font-medium text-foreground'>
                        {formattedAmount}
                      </TableCell>
                      <TableCell>
                        <Badge variant='outline'>
                          {ref.refundMethod === 'gateway' ? 'Gateway Otomatis' : 'Transfer Bank'}
                        </Badge>
                      </TableCell>
                      <TableCell className='max-w-xs truncate text-meta text-muted-foreground'>
                        {ref.reason}
                      </TableCell>
                      <TableCell>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </TableCell>
                      <TableCell className='text-right'>
                        {ref.status !== 'completed' && (
                          <Button
                            variant='outline'
                            size='sm'
                            className='min-h-11'
                            onClick={() => setSelectedRefund(ref)}
                          >
                            <CheckCircle2 data-icon='inline-start' />
                            Konfirmasi Selesai
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={selectedRefund !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedRefund(null)
            setConfirmNote('')
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Konfirmasi Penyelesaian Refund</AlertDialogTitle>
            <AlertDialogDescription>
              Pastikan dana sebesar Rp {selectedRefund?.amountIdr.toLocaleString('id-ID')} telah
              berhasil ditransfer kepada pembeli {selectedRefund?.buyerName ?? ''} via{' '}
              {selectedRefund?.refundMethod === 'gateway' ? 'Gateway' : 'Transfer Manual'}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className='flex flex-col gap-2 py-2'>
            <label htmlFor='refund-note-input' className='text-sm font-medium text-foreground'>
              Catatan Bukti / Nomor Referensi Transfer
            </label>
            <Input
              id='refund-note-input'
              className='min-h-11'
              placeholder='Contoh: Transfer Bank BCA Reff #129384729'
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={confirmRefund.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction disabled={confirmRefund.isPending} onClick={handleConfirm}>
              {confirmRefund.isPending && <Spinner data-icon='inline-start' />}
              Tandai Selesai
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
