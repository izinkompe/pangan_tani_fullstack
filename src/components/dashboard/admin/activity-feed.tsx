'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import type { AdminActivityFeedItem } from '@/types/api/admin'

interface ActivityFeedProps {
  items: AdminActivityFeedItem[]
}

export function ActivityFeed({ items }: ActivityFeedProps) {
  return (
    <Card className='min-w-0'>
      <CardHeader>
        <CardTitle>Aktivitas Operasional Terbaru</CardTitle>
        <CardDescription>Catatan tindakan audit terbaru tanpa data rahasia</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Belum ada aktivitas</EmptyTitle>
              <EmptyDescription>
                Riwayat tindakan verifikasi dan moderasi akan tampil di sini.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className='flex flex-col gap-3'>
            {items.map((item) => (
              <div
                key={item.id}
                className='flex flex-col gap-1 border-b border-border pb-3 last:border-b-0 last:pb-0'
              >
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-sm font-medium text-foreground'>{item.actorName}</span>
                  <span className='font-mono text-meta text-muted-foreground tabular-nums'>
                    {new Date(item.createdAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className='text-meta text-muted-foreground text-pretty'>{item.summary}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
