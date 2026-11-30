'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import type { AdminPriorityQueueItem } from '@/types/api/admin'

interface PriorityQueueProps {
  items: AdminPriorityQueueItem[]
}

const KIND_LABELS: Record<AdminPriorityQueueItem['kind'], string> = {
  verification: 'Verifikasi',
  complaint: 'Pengaduan',
  payment: 'Pembayaran',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Menunggu',
  under_review: 'Ditinjau',
  revision_needed: 'Perlu Revisi',
  open: 'Terbuka',
  in_investigation: 'Investigasi',
}

function formatAgeLabel(ageHours: number): string {
  if (ageHours < 1) return 'Baru masuk'
  if (ageHours < 24) return `${Math.round(ageHours)} jam`
  const days = Math.floor(ageHours / 24)
  return `${days} hari`
}

export function PriorityQueue({ items }: PriorityQueueProps) {
  return (
    <Card className='min-w-0'>
      <CardHeader>
        <CardTitle>Antrean Prioritas</CardTitle>
        <CardDescription>
          Diurutkan berdasarkan umur antrean terlama tanpa sanksi otomatis
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Antrean bersih</EmptyTitle>
              <EmptyDescription>
                Tidak ada pengajuan verifikasi atau pengaduan yang menunggu tindakan.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className='flex flex-col gap-3'>
            {items.map((item) => (
              <Card key={item.id} size='sm'>
                <CardContent className='flex flex-col justify-between gap-3 sm:flex-row sm:items-center'>
                  <div className='flex min-w-0 flex-col gap-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <Badge variant='outline'>{KIND_LABELS[item.kind]}</Badge>
                      <Badge variant='secondary'>{STATUS_LABELS[item.status] ?? item.status}</Badge>
                      <span className='font-mono text-meta text-muted-foreground tabular-nums'>
                        {formatAgeLabel(item.ageHours)}
                      </span>
                    </div>
                    <p className='truncate font-medium text-foreground'>{item.title}</p>
                    <p className='truncate text-meta text-muted-foreground'>{item.subtitle}</p>
                  </div>
                  {item.kind === 'verification' ? (
                    <Button
                      variant='outline'
                      size='sm'
                      className='min-h-11 w-full shrink-0 sm:w-auto'
                      nativeButton={false}
                      render={<Link href={item.href} />}
                    >
                      Tinjau
                    </Button>
                  ) : (
                    <Badge variant='outline' className='shrink-0 self-start sm:self-center'>
                      Dalam antrean
                    </Badge>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
