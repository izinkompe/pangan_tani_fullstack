import Link from 'next/link'
import { CalendarDays, PackagePlus, SearchCheck, Wheat } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const QUICK_LINKS = [
  {
    label: 'Catat Panen',
    href: '/dashboard/panen',
    icon: Wheat,
  },
  {
    label: 'Buat Penawaran',
    href: '/dashboard/penawaran/baru',
    icon: PackagePlus,
  },
  {
    label: 'Agenda Pickup',
    href: '/dashboard/pesanan',
    icon: CalendarDays,
  },
  {
    label: 'Papan Kebutuhan',
    href: '/dashboard/papan-kebutuhan',
    icon: SearchCheck,
  },
] as const

export function QuickActions() {
  return (
    <Card>
      <CardHeader className='pb-3'>
        <CardTitle className='text-base font-semibold'>Aksi Cepat</CardTitle>
      </CardHeader>
      <CardContent className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon
          return (
            <Button
              key={item.href}
              variant='outline'
              nativeButton={false}
              render={<Link href={item.href} />}
              className='h-auto min-h-11 justify-start gap-2.5 px-3 py-2.5'
            >
              <Icon className='size-4 shrink-0 text-primary' aria-hidden='true' />
              <span className='truncate'>{item.label}</span>
            </Button>
          )
        })}
      </CardContent>
    </Card>
  )
}
