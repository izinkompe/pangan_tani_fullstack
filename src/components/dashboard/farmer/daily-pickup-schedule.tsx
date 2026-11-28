'use client'

import { useMemo, useState } from 'react'
import { Calendar, CheckCircle2, Clock, Eye, MapPin } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { toast } from '@/components/ui/toast'
import { useMarkOrderReady } from '@/hooks/api/use-farmer'
import { formatWeightKg } from '@/lib/format'
import type { FarmerFarm } from '@/types/api/farmer-management'
import type { Order } from '@/types/api/orders'
import { DashboardFilterSelect } from '../dashboard-filter-select'

export interface PickupSlotGroup {
  key: string
  timeRange: string
  address: string
  orders: Order[]
}

export function groupPickupOrders(
  orders: Order[],
  selectedDate: string,
  farmFilter: string
): PickupSlotGroup[] {
  const filtered = orders
    .filter((order) => {
      if (order.scheduleSlot.date !== selectedDate) return false
      if (order.status !== 'processing' && order.status !== 'ready_for_pickup') return false
      if (farmFilter !== 'all' && order.farmId !== farmFilter) return false
      return true
    })
    .sort((a, b) => a.scheduleSlot.startTime.localeCompare(b.scheduleSlot.startTime))

  const groups = new Map<string, PickupSlotGroup>()
  for (const order of filtered) {
    const timeRange = `${order.scheduleSlot.startTime}–${order.scheduleSlot.endTime}`
    const address = order.pickupLocation.address
    const key = `${timeRange}::${address}`
    const existing = groups.get(key)
    if (existing) {
      existing.orders.push(order)
    } else {
      groups.set(key, { key, timeRange, address, orders: [order] })
    }
  }
  return Array.from(groups.values())
}

function ReadyToggleButton({ orderId }: { orderId: string }) {
  const markReady = useMarkOrderReady(orderId)

  return (
    <Button
      type='button'
      size='sm'
      disabled={markReady.isPending}
      onClick={() =>
        markReady.mutate(undefined, {
          onSuccess: () => toast.success('Pesanan ditandai siap diambil'),
          onError: (err) => toast.error(err.message),
        })
      }
    >
      {markReady.isPending ? (
        <Spinner data-icon='inline-start' />
      ) : (
        <CheckCircle2 data-icon='inline-start' aria-hidden='true' />
      )}
      <span>Siap diambil</span>
    </Button>
  )
}

export function DailyPickupSchedule({
  orders,
  farms,
  defaultDate,
  onSelectOrder,
}: {
  orders: Order[]
  farms: FarmerFarm[]
  defaultDate: string
  onSelectOrder: (orderId: string) => void
}) {
  const [selectedDate, setSelectedDate] = useState(defaultDate)
  const [farmFilter, setFarmFilter] = useState('all')

  const groups = useMemo(
    () => groupPickupOrders(orders, selectedDate, farmFilter),
    [orders, selectedDate, farmFilter]
  )

  const farmOptions = useMemo(
    () => [
      { value: 'all', label: 'Semua kebun' },
      ...farms.map((farm) => ({ value: farm.id, label: farm.name })),
    ],
    [farms]
  )

  return (
    <div className='space-y-4'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
        <div className='flex items-center gap-2'>
          <Calendar className='size-4 text-muted-foreground' aria-hidden='true' />
          <Input
            type='date'
            aria-label='Filter tanggal pickup'
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className='h-10 w-auto'
          />
        </div>
        <DashboardFilterSelect
          ariaLabel='Filter kebun pickup'
          value={farmFilter}
          onValueChange={setFarmFilter}
          options={farmOptions}
        />
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className='py-10 text-center text-sm text-muted-foreground'>
            Tidak ada jadwal pengambilan aktif untuk tanggal {selectedDate}.
          </CardContent>
        </Card>
      ) : (
        <div className='space-y-4'>
          {groups.map((group) => (
            <Card key={group.key}>
              <CardHeader className='pb-3'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <CardTitle className='flex items-center gap-2 text-base'>
                    <Clock className='size-4 text-primary' aria-hidden='true' />
                    <span>{group.timeRange}</span>
                  </CardTitle>
                  <Badge variant='outline'>{group.orders.length} pesanan</Badge>
                </div>
                <p className='flex items-center gap-1.5 text-sm text-muted-foreground'>
                  <MapPin className='size-3.5 shrink-0' aria-hidden='true' />
                  <span>{group.address}</span>
                </p>
              </CardHeader>
              <CardContent className='space-y-2.5'>
                {group.orders.map((order) => (
                  <div
                    key={order.id}
                    className='flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between'
                  >
                    <div className='space-y-0.5'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='font-medium'>{order.commodityName}</span>
                        <Badge variant={order.status === 'processing' ? 'default' : 'secondary'}>
                          {order.status === 'processing' ? 'Perlu Disiapkan' : 'Siap Diambil'}
                        </Badge>
                      </div>
                      <p className='text-sm text-muted-foreground'>
                        {formatWeightKg(order.quantityKg)} · {order.buyerContactName || 'Pembeli'}
                        {order.buyerContactPhone ? ` (${order.buyerContactPhone})` : ''}
                      </p>
                    </div>
                    <div className='flex flex-wrap items-center gap-2'>
                      {order.status === 'processing' && <ReadyToggleButton orderId={order.id} />}
                      <Button
                        type='button'
                        size='sm'
                        variant='outline'
                        onClick={() => onSelectOrder(order.id)}
                      >
                        <Eye data-icon='inline-start' aria-hidden='true' />
                        <span>Detail</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
