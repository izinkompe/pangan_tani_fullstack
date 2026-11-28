'use client'

import type { QueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/api/query-keys'
import { setCachedAuthUser } from '@/lib/auth/session-cookies'
import { useAuthStore } from '@/stores/use-auth-store'
import { useCheckoutStore } from '@/stores/use-checkout-store'
import { useFarmerOnboardingStore } from '@/stores/use-farmer-onboarding-store'
import type { User } from '@/types/api/auth'

export function syncAuthUserCache(queryClient: QueryClient, user: User | null) {
  setCachedAuthUser(user)
  useAuthStore.getState().setUser(user)
  queryClient.setQueryData(queryKeys.auth.me, user)
  if (user) {
    queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
  }
}

export function clearSensitiveClientState(queryClient: QueryClient) {
  const authStore = useAuthStore.getState()
  authStore.clearAuth()
  authStore.clearRegisterDraft()
  useCheckoutStore.getState().resetCheckoutAttempt()
  useFarmerOnboardingStore.getState().resetDraft()
  syncAuthUserCache(queryClient, null)
  queryClient.removeQueries({ queryKey: queryKeys.profile.detail })
  queryClient.removeQueries({ queryKey: queryKeys.orders.all })
  queryClient.removeQueries({ queryKey: queryKeys.notifications.all })
  queryClient.removeQueries({ queryKey: queryKeys.favorites })
  queryClient.removeQueries({ queryKey: queryKeys.complaints.all })
  queryClient.removeQueries({ queryKey: ['farmer-management'] })
  queryClient.removeQueries({ queryKey: ['verifications'] })
  queryClient.removeQueries({ queryKey: ['admin'] })
  queryClient.removeQueries({ queryKey: ['payments'] })
}
