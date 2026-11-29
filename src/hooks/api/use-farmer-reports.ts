'use client'

import { useQuery } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import { env } from '@/lib/env'
import {
  type DistributionReport,
  DistributionReportSchema,
  type FarmerEarningsSummary,
  FarmerEarningsSummarySchema,
  type FarmerPayoutHistory,
  FarmerPayoutHistorySchema,
} from '@/lib/server/reports/farmer-reports.dto'
import { useCurrentUser } from './use-auth'

export function useFarmerDistributionReport(params: {
  from?: string
  to?: string
  farmId?: string
}) {
  const { data: user } = useCurrentUser()
  const isFarmer = user?.role === 'farmer'

  const search = new URLSearchParams()
  if (params.from) search.set('from', params.from)
  if (params.to) search.set('to', params.to)
  if (params.farmId && params.farmId !== 'all') search.set('farmId', params.farmId)
  const qs = search.toString()

  return useQuery({
    queryKey: queryKeys.farmerManagement.distributionReport(user?.id, params),
    queryFn: () =>
      apiClient<DistributionReport>(
        `/api/farmer/reports/distribution${qs ? `?${qs}` : ''}`,
        DistributionReportSchema
      ),
    enabled: isFarmer,
    staleTime: 60 * 1000,
  })
}

export function useFarmerEarningsSummary(params: { from?: string; to?: string }) {
  const { data: user } = useCurrentUser()
  const enabled = user?.role === 'farmer' && Boolean(env.NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI)

  const search = new URLSearchParams()
  if (params.from) search.set('from', params.from)
  if (params.to) search.set('to', params.to)
  const qs = search.toString()

  return useQuery({
    queryKey: queryKeys.farmerManagement.earningsSummary(user?.id, params),
    queryFn: () =>
      apiClient<FarmerEarningsSummary>(
        `/api/farmer/earnings${qs ? `?${qs}` : ''}`,
        FarmerEarningsSummarySchema
      ),
    enabled,
    staleTime: 60 * 1000,
  })
}

export function useFarmerPayoutHistory() {
  const { data: user } = useCurrentUser()
  const enabled = user?.role === 'farmer' && Boolean(env.NEXT_PUBLIC_ENABLE_FARMER_PAYOUT_UI)

  return useQuery({
    queryKey: queryKeys.farmerManagement.payoutHistory(user?.id),
    queryFn: () => apiClient<FarmerPayoutHistory>('/api/farmer/payouts', FarmerPayoutHistorySchema),
    enabled,
    staleTime: 60 * 1000,
  })
}
