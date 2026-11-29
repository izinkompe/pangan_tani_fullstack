'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'

import { apiClient } from '@/lib/api/client'
import { queryKeys } from '@/lib/api/query-keys'
import {
  type HarvestLot,
  HarvestLotSchema,
  type SaveHarvestLotRequest,
} from '@/types/api/harvest-lots'
import { useCurrentUser } from './use-auth'

const HarvestLotListSchema = z.array(HarvestLotSchema)

export function useFarmerHarvestLots() {
  const { data: user } = useCurrentUser()
  const isFarmer = user?.role === 'farmer'

  return useQuery({
    queryKey: queryKeys.farmerManagement.harvestLots(user?.id),
    queryFn: () => apiClient<HarvestLot[]>('/api/farmer/harvest-lots', HarvestLotListSchema),
    enabled: isFarmer,
    staleTime: 30 * 1000,
  })
}

export function useCreateHarvestLot() {
  const queryClient = useQueryClient()
  const { data: user } = useCurrentUser()

  return useMutation({
    mutationFn: (payload: SaveHarvestLotRequest) =>
      apiClient<HarvestLot>('/api/farmer/harvest-lots', HarvestLotSchema, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.farmerManagement.harvestLots(user?.id),
      })
    },
  })
}

export function useUpdateHarvestLot() {
  const queryClient = useQueryClient()
  const { data: user } = useCurrentUser()

  return useMutation({
    mutationFn: ({ lotId, payload }: { lotId: string; payload: SaveHarvestLotRequest }) =>
      apiClient<HarvestLot>(
        '/api/farmer/harvest-lots/' + encodeURIComponent(lotId),
        HarvestLotSchema,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.farmerManagement.harvestLots(user?.id),
      })
      queryClient.invalidateQueries({
        queryKey: queryKeys.farmerManagement.harvestLot(variables.lotId, user?.id),
      })
    },
  })
}

export function useDeleteHarvestLot() {
  const queryClient = useQueryClient()
  const { data: user } = useCurrentUser()

  return useMutation({
    mutationFn: (lotId: string) =>
      apiClient<{ deleted: boolean }>(
        '/api/farmer/harvest-lots/' + encodeURIComponent(lotId),
        z.object({ deleted: z.boolean() }),
        {
          method: 'DELETE',
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.farmerManagement.harvestLots(user?.id),
      })
    },
  })
}
