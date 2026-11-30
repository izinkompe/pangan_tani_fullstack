'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import {
  type FarmerVerificationDetail,
  FarmerVerificationDetailSchema,
  type PatchFarmerVerificationBodyDTO,
} from '@/lib/server/farmers/farmer-verification.dto'
import { useCurrentUser } from './use-auth'

export function useFarmerVerification() {
  const { data: user } = useCurrentUser()
  const isFarmer = user?.role === 'farmer'

  return useQuery({
    queryKey: queryKeys.verifications.farmerStatus,
    queryFn: () =>
      apiClient<FarmerVerificationDetail>(
        '/api/farmer/verification',
        FarmerVerificationDetailSchema
      ),
    enabled: isFarmer,
    staleTime: 30 * 1000,
  })
}

export function useReviseFarmerVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: PatchFarmerVerificationBodyDTO) =>
      apiClient<FarmerVerificationDetail>(
        '/api/farmer/verification',
        FarmerVerificationDetailSchema,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.verifications.farmerStatus, updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
    },
  })
}
