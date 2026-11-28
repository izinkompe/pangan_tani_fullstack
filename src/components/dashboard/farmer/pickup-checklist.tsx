'use client'

import { useState } from 'react'
import { ClipboardCheck } from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'

const CHECKLIST_ITEMS = [
  { id: 'condition', label: 'Kondisi komoditas sesuai deskripsi penawaran' },
  { id: 'weight', label: 'Berat timbangan aktual sesuai jumlah pesanan' },
  { id: 'packaging', label: 'Kemasan rapi dan aman untuk pengambilan mandiri' },
  { id: 'access', label: 'Titik jemput dan akses kebun siap dikunjungi pembeli' },
] as const

export function PickupChecklist({ orderId }: { orderId: string }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const doneCount = CHECKLIST_ITEMS.filter((item) => checked[item.id]).length

  return (
    <Card size='sm'>
      <CardHeader className='pb-2'>
        <div className='flex items-center justify-between gap-2'>
          <CardTitle className='flex items-center gap-2 text-sm font-semibold'>
            <ClipboardCheck className='size-4 text-primary' aria-hidden='true' />
            <span>Daftar Periksa Persiapan</span>
          </CardTitle>
          <span className='text-meta text-muted-foreground'>
            {doneCount}/{CHECKLIST_ITEMS.length} siap
          </span>
        </div>
        <CardDescription>
          Alat bantu internal sebelum menandai pesanan siap diambil.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-2.5'>
        {CHECKLIST_ITEMS.map((item) => {
          const inputId = `${orderId}-check-${item.id}`
          return (
            <label
              key={item.id}
              htmlFor={inputId}
              className='flex cursor-pointer items-start gap-2.5 text-sm'
            >
              <Checkbox
                id={inputId}
                checked={Boolean(checked[item.id])}
                onCheckedChange={(value) =>
                  setChecked((prev) => ({ ...prev, [item.id]: Boolean(value) }))
                }
              />
              <span className={checked[item.id] ? 'text-muted-foreground line-through' : ''}>
                {item.label}
              </span>
            </label>
          )
        })}
      </CardContent>
    </Card>
  )
}
