'use client'

import { RotateCcw } from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatWeightKg } from '@/lib/format'
import type { Order } from '@/types/api/orders'
import { RestockDecisionForm } from './order-action-forms'

export function RestockDecisionCard({
  order,
  onSuccess,
}: {
  order: Order
  onSuccess: (message: string) => void
}) {
  return (
    <Card size='sm'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-sm font-semibold'>
          <RotateCcw className='icon-sm text-primary' aria-hidden='true' />
          <span>Keputusan Stok Pesanan Batal</span>
        </CardTitle>
        <CardDescription>
          Pesanan {formatWeightKg(order.quantityKg)} {order.commodityName} dibatalkan. Tentukan
          apakah stok dikembalikan ke penawaran aktif atau dicatat tidak layak jual.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RestockDecisionForm order={order} onSuccess={onSuccess} />
      </CardContent>
    </Card>
  )
}
