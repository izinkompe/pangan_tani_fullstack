'use client'

import { useState } from 'react'
import { CalendarClock, CheckCircle2 } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { useFarmerOrderComplaints, useMarkOrderReady } from '@/hooks/api/use-farmer'
import { analyzeWeightDiscrepancy } from '@/lib/data/order-pickup-helpers'
import { formatDate } from '@/lib/format'
import type { Order, OrderStatus } from '@/types/api/orders'
import { ComplaintClarificationCard } from './complaint-clarification-card'
import { ScheduleProposalForm } from './order-action-forms'
import { PickupChecklist } from './pickup-checklist'
import { RestockDecisionCard } from './restock-decision-card'

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Menunggu Pembayaran',
  payment_submitted: 'Bukti Terkirim',
  processing: 'Perlu Disiapkan',
  ready_for_pickup: 'Siap Diambil',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  disputed: 'Dalam Tinjauan',
}

const SCHEDULE_PROPOSAL_STATUS_LABELS: Record<'pending' | 'accepted' | 'rejected', string> = {
  pending: 'Menunggu persetujuan',
  accepted: 'Disetujui',
  rejected: 'Ditolak',
}

export function OrderDetailSheet({
  order,
  farmName,
  onOpenChange,
}: {
  order: Order | null
  farmName?: string
  onOpenChange: (open: boolean) => void
}) {
  const [notice, setNotice] = useState<string | null>(null)
  const markReady = useMarkOrderReady(order?.id ?? '')
  const { data: complaints = [] } = useFarmerOrderComplaints(order?.id)

  if (!order) {
    return (
      <Sheet open={false} onOpenChange={onOpenChange}>
        <SheetContent side='right' />
      </Sheet>
    )
  }

  const weightInfo =
    order.confirmedWeightKg !== undefined
      ? analyzeWeightDiscrepancy(order.quantityKg, order.confirmedWeightKg, order.pricePerKg)
      : null

  return (
    <Sheet open={Boolean(order)} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle>Detail pesanan {order.commodityName}</SheetTitle>
        </SheetHeader>

        <div className='flex flex-col gap-5 p-4'>
          {notice && (
            <Alert>
              <CheckCircle2 />
              <AlertDescription>{notice}</AlertDescription>
            </Alert>
          )}

          <div className='flex flex-wrap items-center justify-between gap-2'>
            <span className='text-meta text-muted-foreground'>
              {farmName ?? order.pickupLocation.address} · {formatDate(order.createdAt)}
            </span>
            <Badge variant={order.status === 'processing' ? 'default' : 'secondary'}>
              {ORDER_STATUS_LABELS[order.status]}
            </Badge>
          </div>

          <Card size='sm'>
            <CardContent>
              <dl className='grid grid-cols-1 gap-3 text-sm sm:grid-cols-2'>
                <div>
                  <dt className='text-meta text-muted-foreground'>Pembeli</dt>
                  <dd className='font-medium text-foreground'>
                    {order.buyerContactName || '-'}
                    {order.buyerOrganization ? ` (${order.buyerOrganization})` : ''}
                  </dd>
                </div>
                <div>
                  <dt className='text-meta text-muted-foreground'>Kontak pembeli</dt>
                  <dd className='font-mono text-foreground'>{order.buyerContactPhone || '-'}</dd>
                </div>
                <div>
                  <dt className='text-meta text-muted-foreground'>Berat dipesan</dt>
                  <dd className='font-mono font-semibold text-foreground tabular-nums'>
                    {order.quantityKg.toLocaleString('id-ID')} kg
                  </dd>
                </div>
                <div>
                  <dt className='text-meta text-muted-foreground'>Total nilai transaksi</dt>
                  <dd className='font-mono font-semibold text-foreground tabular-nums'>
                    Rp {order.totalPrice.toLocaleString('id-ID')}
                  </dd>
                </div>
                <div>
                  <dt className='text-meta text-muted-foreground'>Jadwal pengambilan</dt>
                  <dd className='text-foreground tabular-nums'>
                    {order.scheduleSlot.date} ({order.scheduleSlot.startTime}–
                    {order.scheduleSlot.endTime})
                  </dd>
                </div>
                <div>
                  <dt className='text-meta text-muted-foreground'>Lokasi titik ambil</dt>
                  <dd className='text-foreground'>{order.pickupLocation.address}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {order.proposedScheduleSlot && (
            <Alert>
              <CalendarClock />
              <AlertDescription>
                Usulan jadwal baru: {order.proposedScheduleSlot.date} (
                {order.proposedScheduleSlot.startTime}–{order.proposedScheduleSlot.endTime}) ·
                Status: {SCHEDULE_PROPOSAL_STATUS_LABELS[order.scheduleProposalStatus ?? 'pending']}
              </AlertDescription>
            </Alert>
          )}

          {weightInfo && (
            <Alert>
              <CheckCircle2 />
              <AlertTitle>
                Berat aktual diterima: {order.confirmedWeightKg?.toLocaleString('id-ID')} kg
              </AlertTitle>
              {weightInfo.hasDiscrepancy && order.weightDiscrepancyNote && (
                <AlertDescription>{order.weightDiscrepancyNote}</AlertDescription>
              )}
            </Alert>
          )}

          {order.status === 'pending_payment' && (
            <Alert>
              <AlertDescription>
                Menunggu pembayaran pembeli. Aksi penyiapan pesanan akan terbuka otomatis setelah
                pembayaran terkonfirmasi.
              </AlertDescription>
            </Alert>
          )}

          {order.status === 'processing' && <PickupChecklist orderId={order.id} />}

          {order.status === 'processing' && (
            <Button
              disabled={markReady.isPending}
              onClick={() =>
                markReady.mutate(undefined, {
                  onSuccess: () => {
                    toast.success('Pesanan ditandai siap diambil oleh pembeli.')
                    setNotice('Pesanan ditandai siap diambil oleh pembeli.')
                  },
                })
              }
            >
              {markReady.isPending ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <CheckCircle2 data-icon='inline-start' aria-hidden='true' />
              )}
              <span>Tandai siap diambil</span>
            </Button>
          )}

          {['processing', 'ready_for_pickup'].includes(order.status) && (
            <>
              <Separator />
              <ScheduleProposalForm key={order.id} order={order} onSuccess={setNotice} />
            </>
          )}

          {order.status === 'cancelled' && !order.restockDecision && (
            <>
              <Separator />
              <RestockDecisionCard key={order.id} order={order} onSuccess={setNotice} />
            </>
          )}

          {order.status === 'cancelled' && order.restockDecision && (
            <Alert>
              <AlertDescription>
                Keputusan stok batal:{' '}
                {order.restockDecision === 'restocked'
                  ? 'Dikembalikan ke stok tersedia'
                  : 'Tidak dikembalikan karena kondisi menurun'}
              </AlertDescription>
            </Alert>
          )}

          {complaints.map((complaint) => (
            <div key={complaint.id} className='flex flex-col gap-3'>
              <Separator />
              <ComplaintClarificationCard complaint={complaint} onSuccess={setNotice} />
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
