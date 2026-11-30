'use client'

import Link from 'next/link'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useFarmerOrderComplaints, useFarmerOrders } from '@/hooks/api/use-farmer'
import { useFarmerOffers, useFarmerStoreSettings } from '@/hooks/api/use-farmer-management'
import { useNeedsBoard } from '@/hooks/api/use-needs-board'
import { getJakartaDate } from '@/lib/data/needs-board-helpers'
import type { User } from '@/types/api/auth'
import { DashboardPageHeader } from './dashboard-page-header'
import { ExpiringOfferAlert } from './farmer/expiring-offer-alert'
import { FarmerVerificationBanner } from './farmer/farmer-verification-banner'
import { MatchedNeeds } from './farmer/matched-needs'
import { OrderActionCenter } from './farmer/order-action-center'
import { QuickActions } from './farmer/quick-actions'

interface FarmerOverviewProps {
  user?: User | null
}

export function FarmerOverview({ user }: FarmerOverviewProps) {
  const { data: store } = useFarmerStoreSettings()
  const { data: offers = [], isLoading: offersLoading } = useFarmerOffers()
  const { data: orders = [], isLoading: ordersLoading } = useFarmerOrders()
  const { data: complaints = [], isLoading: complaintsLoading } = useFarmerOrderComplaints()
  const { data: needs = [], isLoading: needsLoading } = useNeedsBoard()

  const displayName = user?.name ?? 'Mitra Petani'
  const organization = store?.storeName ?? user?.organization ?? 'Kelompok Tani Mitra'
  const isVerified = user?.isVerifiedFarmer ?? false
  const todayDate = getJakartaDate()
  const storeCommodities = store?.primaryCommodities ?? user?.primaryCommodities ?? []

  return (
    <div className='flex w-full flex-col gap-6'>
      <DashboardPageHeader
        title={`Selamat datang, ${displayName}`}
        subtitle={organization}
        badge={
          <Badge variant={isVerified ? 'default' : 'secondary'}>
            {isVerified ? 'Petani Terverifikasi' : 'Menunggu Verifikasi'}
          </Badge>
        }
        actions={
          <Button nativeButton={false} render={<Link href='/dashboard/penawaran/baru' />}>
            Buat penawaran
          </Button>
        }
      />

      <FarmerVerificationBanner
        isVerified={isVerified}
        verificationStatus={user?.verificationStatus}
        context='overview'
      />

      <OrderActionCenter
        orders={orders}
        complaints={complaints}
        todayDate={todayDate}
        isLoading={ordersLoading || complaintsLoading}
      />

      {offersLoading ? (
        <Skeleton className='h-24 w-full' />
      ) : (
        <ExpiringOfferAlert offers={offers} />
      )}

      <MatchedNeeds
        needs={needs}
        offers={offers}
        storeCommodities={storeCommodities}
        isLoading={needsLoading || offersLoading}
      />

      <QuickActions />
    </div>
  )
}
