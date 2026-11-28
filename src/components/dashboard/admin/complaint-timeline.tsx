'use client'

import { useState } from 'react'
import Image from 'next/image'
import { AlertTriangle, CheckCircle2, Package, Plus, Store, User } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import {
  useAdminComplaintDetail,
  useConfirmAdminRefund,
  useCreateAdminRefund,
  useUpdateAdminComplaint,
} from '@/hooks/api/use-admin'
import type { AdminComplaintItem, ComplaintStatus, ComplaintType } from '@/types/api/admin'
import { DashboardFilterSelect } from '../dashboard-filter-select'

interface ComplaintTimelineProps {
  complaint: AdminComplaintItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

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

export function ComplaintTimeline({ complaint, open, onOpenChange }: ComplaintTimelineProps) {
  const { data: detail } = useAdminComplaintDetail(complaint?.id ?? null, open)
  const updateComplaint = useUpdateAdminComplaint()
  const createRefund = useCreateAdminRefund()
  const confirmRefund = useConfirmAdminRefund()

  const active = detail ?? complaint

  const [selectedStatus, setSelectedStatus] = useState<'in_investigation' | 'resolved' | 'closed'>(
    'in_investigation'
  )
  const [resolutionNote, setResolutionNote] = useState('')
  const [requiresRefund, setRequiresRefund] = useState(false)
  const [showCreateRefund, setShowCreateRefund] = useState(false)
  const [refundAmount, setRefundAmount] = useState(0)
  const [refundReason, setRefundReason] = useState('')

  if (!active) return null

  const typeLabel = COMPLAINT_TYPE_LABELS[active.type] ?? active.type
  const statusMeta = COMPLAINT_STATUS_LABELS[active.status]
  const completedRefundExists = detail?.refunds?.some((r) => r.status === 'completed')

  async function handleUpdateResolution() {
    if (!active) return
    if (!resolutionNote.trim() || resolutionNote.trim().length < 5) {
      toast.error('Catatan Diperlukan', 'Masukkan catatan resolusi minimal 5 karakter.')
      return
    }

    if (
      (selectedStatus === 'resolved' || selectedStatus === 'closed') &&
      requiresRefund &&
      !completedRefundExists
    ) {
      toast.error(
        'Refund Belum Selesai',
        'Kewajiban refund ditandai. Proses dan konfirmasi transaksi refund terlebih dahulu sebelum menyelesaikan pengaduan.'
      )
      return
    }

    try {
      await updateComplaint.mutateAsync({
        complaintId: active.id,
        status: selectedStatus,
        resolutionNote: resolutionNote.trim(),
        requiresRefund,
      })
      toast.success('Resolusi Diperbarui', 'Status pengaduan berhasil disimpan.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal memperbarui resolusi.'
      toast.error('Gagal Simpan', message)
    }
  }

  async function handleCreateRefund() {
    if (!active) return
    if (refundAmount <= 0) {
      toast.error('Nominal Tidak Valid', 'Nominal refund harus lebih dari 0.')
      return
    }
    if (!refundReason.trim() || refundReason.trim().length < 5) {
      toast.error('Alasan Diperlukan', 'Masukkan alasan refund minimal 5 karakter.')
      return
    }

    try {
      await createRefund.mutateAsync({
        orderId: active.orderId,
        complaintId: active.id,
        amount: refundAmount,
        reason: refundReason.trim(),
        refundMethod: 'gateway',
      })
      toast.success('Entri Refund Dibuat', 'Transaksi refund berhasil ditambahkan.')
      setShowCreateRefund(false)
      setRefundReason('')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membuat refund.'
      toast.error('Gagal Refund', message)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-full sm:max-w-2xl'>
        <SheetHeader>
          <div className='flex flex-wrap items-center gap-2'>
            <SheetTitle>Pusat Resolusi Pengaduan</SheetTitle>
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge variant='outline'>{typeLabel}</Badge>
          </div>
          <SheetDescription>
            Investigasi keluhan serah terima, klarifikasi pihak terkait, dan audit pengembalian
            dana.
          </SheetDescription>
        </SheetHeader>

        <div className='flex flex-col gap-5 p-4'>
          <div className='grid grid-cols-1 gap-3 rounded-lg border border-border p-3 text-sm sm:grid-cols-2'>
            <div className='flex items-start gap-2'>
              <Package className='mt-0.5 text-muted-foreground' />
              <div>
                <p className='text-muted-foreground'>Komoditas</p>
                <p className='font-medium text-foreground'>{active.commodityName}</p>
                <p className='font-mono text-meta text-muted-foreground'>
                  Total Order: Rp {active.orderTotalPrice.toLocaleString('id-ID')} (
                  {active.orderQuantityKg} kg)
                </p>
              </div>
            </div>

            <div className='flex items-start gap-2'>
              <Store className='mt-0.5 text-muted-foreground' />
              <div>
                <p className='text-muted-foreground'>Petani & Toko</p>
                <p className='font-medium text-foreground'>{active.storeName}</p>
                <p className='text-meta text-muted-foreground'>{active.farmerName}</p>
              </div>
            </div>

            <div className='flex items-start gap-2'>
              <User className='mt-0.5 text-muted-foreground' />
              <div>
                <p className='text-muted-foreground'>Pembeli Pelapor</p>
                <p className='font-medium text-foreground'>{active.buyerName}</p>
              </div>
            </div>

            <div>
              <p className='text-muted-foreground'>Bobot Timbang Dikonfirmasi</p>
              <p className='font-mono text-base font-semibold text-foreground'>
                {active.confirmedWeightKg ? `${active.confirmedWeightKg} kg` : 'Belum ditimbang'}
              </p>
              {active.weightDifferenceKg && active.weightDifferenceKg > 0 && (
                <p className='font-mono text-meta text-destructive'>
                  Selisih kurang: {active.weightDifferenceKg} kg (Estimasi: Rp{' '}
                  {active.estimatedRefundAmount?.toLocaleString('id-ID')})
                </p>
              )}
            </div>
          </div>

          <Card size='sm'>
            <CardHeader className='pb-1'>
              <CardTitle className='text-base font-semibold'>Deskripsi Masalah</CardTitle>
            </CardHeader>
            <CardContent>
              <p className='text-sm text-foreground'>{active.description}</p>
            </CardContent>
          </Card>

          {detail?.attachments && detail.attachments.length > 0 && (
            <div className='flex flex-col gap-2'>
              <h3 className='text-sm font-semibold text-foreground'>Bukti Foto Terlampir</h3>
              <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
                {detail.attachments.map((att) => (
                  <div
                    key={att.id}
                    className='aspect-video relative overflow-hidden rounded-lg border border-border bg-muted'
                  >
                    <Image
                      src={att.url}
                      alt={att.fileName}
                      fill
                      className='object-cover'
                      unoptimized
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          <div className='flex flex-col gap-3'>
            <div className='flex items-center justify-between'>
              <h3 className='text-sm font-semibold text-foreground'>
                Transaksi Pengembalian Dana (Refund)
              </h3>
              {!showCreateRefund && (
                <Button
                  variant='outline'
                  size='sm'
                  className='min-h-11'
                  onClick={() => {
                    setRefundAmount(active.estimatedRefundAmount ?? 0)
                    setShowCreateRefund(true)
                  }}
                >
                  <Plus data-icon='inline-start' />
                  Buat Refund
                </Button>
              )}
            </div>

            {showCreateRefund && (
              <div className='flex flex-col gap-3 rounded-lg border border-border bg-card p-3'>
                <p className='text-sm font-medium text-foreground'>Form Pengembalian Dana Baru</p>
                <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                  <div>
                    <label className='text-meta text-muted-foreground'>Nominal Refund (Rp)</label>
                    <Input
                      type='number'
                      className='min-h-11 font-mono'
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className='text-meta text-muted-foreground'>Alasan / Keterangan</label>
                    <Input
                      className='min-h-11'
                      placeholder='Contoh: Penyesuaian selisih berat 2 kg'
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                    />
                  </div>
                </div>
                <div className='flex justify-end gap-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    className='min-h-11'
                    onClick={() => setShowCreateRefund(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    size='sm'
                    className='min-h-11'
                    disabled={createRefund.isPending}
                    onClick={handleCreateRefund}
                  >
                    {createRefund.isPending && <Spinner data-icon='inline-start' />}
                    Simpan Refund
                  </Button>
                </div>
              </div>
            )}

            {detail?.refunds && detail.refunds.length > 0 ? (
              <div className='flex flex-col gap-2'>
                {detail.refunds.map((ref) => (
                  <div
                    key={ref.id}
                    className='flex flex-col justify-between gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center'
                  >
                    <div className='flex flex-col gap-0.5'>
                      <span className='font-mono font-medium text-foreground'>
                        {ref.referenceCode} · Rp {ref.amountIdr.toLocaleString('id-ID')}
                      </span>
                      <span className='text-meta text-muted-foreground'>
                        Alasan: {ref.reason} · Metode: {ref.refundMethod}
                      </span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Badge variant={ref.status === 'completed' ? 'default' : 'secondary'}>
                        {ref.status === 'completed' ? 'Selesai' : 'Pending'}
                      </Badge>
                      {ref.status !== 'completed' && (
                        <Button
                          variant='outline'
                          size='sm'
                          className='min-h-11'
                          disabled={confirmRefund.isPending}
                          onClick={() =>
                            confirmRefund.mutate({
                              refundId: ref.id,
                              note: 'Dikonfirmasi admin melalui panel pengaduan',
                            })
                          }
                        >
                          <CheckCircle2 data-icon='inline-start' />
                          Konfirmasi
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className='text-meta text-muted-foreground'>Belum ada transaksi refund dibuat.</p>
            )}
          </div>

          <Separator />

          <div className='flex flex-col gap-3 rounded-lg border border-border p-3'>
            <h3 className='text-sm font-semibold text-foreground'>Putusan Resolusi Admin</h3>

            <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
              <label className='text-sm text-foreground sm:w-36'>Status Baru:</label>
              <DashboardFilterSelect
                ariaLabel='Pilih status akhir pengaduan'
                value={selectedStatus}
                onValueChange={(val) =>
                  setSelectedStatus(val as 'in_investigation' | 'resolved' | 'closed')
                }
                options={[
                  { value: 'in_investigation', label: 'Dalam Investigasi' },
                  { value: 'resolved', label: 'Diselesaikan' },
                  { value: 'closed', label: 'Ditutup' },
                ]}
              />
            </div>

            <div className='flex flex-col gap-1'>
              <label className='text-sm text-foreground'>Catatan Resolusi Resmi</label>
              <Textarea
                className='min-h-24'
                placeholder='Tuliskan hasil investigasi dan solusi yang diputuskan bagi pembeli dan petani...'
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
              />
            </div>

            <div className='flex items-center gap-2 pt-1'>
              <Checkbox
                id='requires-refund-check'
                checked={requiresRefund}
                onCheckedChange={(checked) => setRequiresRefund(Boolean(checked))}
              />
              <label htmlFor='requires-refund-check' className='text-sm text-foreground'>
                Pengaduan ini mewajibkan pengembalian dana (refund) kepada pembeli
              </label>
            </div>

            {requiresRefund && !completedRefundExists && (
              <Alert variant='destructive'>
                <AlertTriangle />
                <AlertDescription className='text-meta'>
                  Perhatian: Anda menandai kewajiban refund. Resolusi pengaduan tidak dapat
                  diselesaikan sebelum entri refund dibuat dan terkonfirmasi selesai.
                </AlertDescription>
              </Alert>
            )}

            <Button
              className='min-h-11 w-full'
              disabled={updateComplaint.isPending}
              onClick={handleUpdateResolution}
            >
              {updateComplaint.isPending && <Spinner data-icon='inline-start' />}
              Simpan Putusan Resolusi
            </Button>
          </div>
        </div>

        <SheetFooter className='border-t border-border bg-popover'>
          <Button variant='outline' className='min-h-11 w-full' onClick={() => onOpenChange(false)}>
            Tutup Panel
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
