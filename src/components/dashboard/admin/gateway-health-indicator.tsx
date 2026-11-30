'use client'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { AdminGatewayHealth } from '@/types/api/admin'

interface GatewayHealthIndicatorProps {
  health: AdminGatewayHealth
}

const STATUS_BADGE: Record<
  AdminGatewayHealth['status'],
  { label: string; variant: 'default' | 'secondary' | 'destructive' }
> = {
  connected: { label: 'Terhubung', variant: 'default' },
  degraded: { label: 'Terdegradasi', variant: 'destructive' },
  unconfigured: { label: 'Parsial', variant: 'secondary' },
}

export function GatewayHealthIndicator({ health }: GatewayHealthIndicatorProps) {
  const badge = STATUS_BADGE[health.status]
  const formattedTime = new Date(health.lastCheckedAt).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <Card className='min-w-0'>
      <CardHeader className='flex flex-row items-start justify-between gap-2 pb-2'>
        <div className='flex flex-col gap-1'>
          <CardTitle>Status Layanan</CardTitle>
          <CardDescription>{health.provider}</CardDescription>
        </div>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </CardHeader>
      <CardContent className='flex flex-col gap-2 text-meta text-muted-foreground'>
        <p className='text-pretty'>{health.message}</p>
        <p className='font-mono text-meta tabular-nums'>Pemeriksaan terakhir: {formattedTime}</p>
      </CardContent>
    </Card>
  )
}
