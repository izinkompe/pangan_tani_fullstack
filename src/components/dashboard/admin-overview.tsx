'use client'

import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminOverview } from '@/hooks/api/use-admin'
import type { User } from '@/types/api/auth'
import { ActivityFeed } from './admin/activity-feed'
import { GatewayHealthIndicator } from './admin/gateway-health-indicator'
import { OperationalKpiCards } from './admin/operational-kpi-cards'
import { PriorityQueue } from './admin/priority-queue'
import { DashboardPageHeader } from './dashboard-page-header'

interface AdminOverviewProps {
  user?: User | null
}

export function AdminOverview({ user }: AdminOverviewProps) {
  const { data: overview, isLoading, isError } = useAdminOverview()
  const displayName = user?.name ?? 'Admin Operasional'

  return (
    <div className='flex w-full flex-col gap-6'>
      <DashboardPageHeader
        title='Ringkasan Operasional'
        subtitle={`Operator internal: ${displayName}`}
        actions={
          <Button
            className='min-h-11'
            nativeButton={false}
            render={<Link href='/dashboard/admin/verifikasi' />}
          >
            Tinjau antrean verifikasi
          </Button>
        }
      />

      {isError && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>
            Gagal memuat ringkasan operasional. Periksa izin peran atau koneksi API.
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className='flex flex-col gap-6'>
          <div className='grid grid-cols-1 gap-4 lg:grid-cols-12'>
            <Skeleton className='h-36 w-full lg:col-span-5' />
            <Skeleton className='h-36 w-full lg:col-span-7' />
          </div>
          <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
            <Skeleton className='h-72 w-full lg:col-span-7' />
            <Skeleton className='h-72 w-full lg:col-span-5' />
          </div>
        </div>
      ) : (
        overview && (
          <>
            <OperationalKpiCards kpis={overview.kpis} />
            <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
              <div className='min-w-0 lg:col-span-7'>
                <PriorityQueue items={overview.priorityQueue} />
              </div>
              <div className='flex min-w-0 flex-col gap-6 lg:col-span-5'>
                <GatewayHealthIndicator health={overview.gatewayHealth} />
                <ActivityFeed items={overview.activityFeed} />
              </div>
            </div>
          </>
        )
      )}
    </div>
  )
}
