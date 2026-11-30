'use client'

import { useState } from 'react'
import { ClipboardCheck } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'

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
      <CardHeader>
        <div className='flex items-center justify-between gap-2'>
          <CardTitle className='flex items-center gap-2 text-sm font-semibold'>
            <ClipboardCheck className='icon-sm text-primary' aria-hidden='true' />
            <span>Daftar Periksa Persiapan</span>
          </CardTitle>
          <Badge variant='secondary'>
            {doneCount}/{CHECKLIST_ITEMS.length} siap
          </Badge>
        </div>
        <CardDescription>
          Alat bantu internal sebelum menandai pesanan siap diambil.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className='gap-2.5'>
          {CHECKLIST_ITEMS.map((item) => {
            const inputId = `${orderId}-check-${item.id}`
            return (
              <Field key={item.id} orientation='horizontal'>
                <Checkbox
                  id={inputId}
                  checked={Boolean(checked[item.id])}
                  onCheckedChange={(value) =>
                    setChecked((prev) => ({ ...prev, [item.id]: Boolean(value) }))
                  }
                />
                <FieldLabel
                  htmlFor={inputId}
                  className={checked[item.id] ? 'text-muted-foreground line-through' : undefined}
                >
                  {item.label}
                </FieldLabel>
              </Field>
            )
          })}
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
