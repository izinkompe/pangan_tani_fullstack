'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { useHydrated } from '@/hooks/use-hydrated'
import { clearSensitiveClientState, syncAuthUserCache } from '@/hooks/api/use-auth-cache'
import { apiClient } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import { queryKeys } from '@/lib/api/query-keys'
import { authClient, normalizeAuthError } from '@/lib/auth/auth-client'
import { isEmailNotVerifiedError } from '@/lib/auth/email-verification'
import { isAuthRelaxed } from '@/lib/auth/rbac'
import { AuthMeResponseSchema, AuthSessionResponseSchema } from '@/lib/auth/auth-response'
import {
  clearSessionRoleCookies,
  getCachedAuthUser,
  setCachedAuthUser,
  setPreviewRoleCookie,
  setSessionRoleCookies,
} from '@/lib/auth/session-cookies'
import {
  UserRoleSchema,
  UserSchema,
  type BuyerRegisterRequest,
  type FarmerRegisterRequest,
  type LoginRequest,
  type SaveBuyerAddressRequest,
  type UpdateProfileRequest,
  type User,
  type UserRole,
  type VerifyPhoneRequest,
} from '@/types/api/auth'
import { useAuthStore } from '@/stores/use-auth-store'
import { useFarmerOnboardingStore } from '@/stores/use-farmer-onboarding-store'

export function useCurrentUser() {
  const hydrated = useHydrated()

  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async () => {
      try {
        const user = await apiClient<User | null>('/api/auth/me', AuthMeResponseSchema, {
          silentStatuses: [401, 404],
        })
        setCachedAuthUser(user)
        useAuthStore.getState().setUser(user)
        if (!user) {
          void clearSessionRoleCookies()
        }
        return user
      } catch (error) {
        void clearSessionRoleCookies()
        useAuthStore.getState().setUser(null)
        if (error instanceof ApiError && (error.status === 401 || error.status === 404)) {
          return null
        }
        throw error
      }
    },
    placeholderData: () => (hydrated ? (getCachedAuthUser() ?? undefined) : undefined),
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
}

async function fetchCurrentProfileOrThrow(): Promise<User> {
  const user = await apiClient<User | null>('/api/auth/me', AuthMeResponseSchema, {
    silentStatuses: [401, 404],
  })
  if (!user) {
    throw new ApiError(401, 'Sesi autentikasi tidak ditemukan setelah masuk', 'UNAUTHORIZED')
  }
  return user
}

type LoginResult =
  | { user: User; requiresEmailVerification: false }
  | { user: null; requiresEmailVerification: true; email: string }

async function resetPreviousSessionBeforeSwitch(queryClient: ReturnType<typeof useQueryClient>) {
  if (useAuthStore.getState().user) {
    await authClient.signOut().catch(() => undefined)
  }
  await clearSessionRoleCookies().catch(() => undefined)
  clearSensitiveClientState(queryClient)
}

async function signInWithRole(
  credentials: LoginRequest,
  allowedRoles?: ReadonlyArray<UserRole>,
  wrongRoleMessage?: string
): Promise<LoginResult> {
  const result = await authClient.signIn.email({
    email: credentials.email,
    password: credentials.password,
  })
  if (result.error) {
    if (isEmailNotVerifiedError(result.error)) {
      return {
        user: null,
        requiresEmailVerification: true,
        email: credentials.email.trim(),
      }
    }
    throw normalizeAuthError(result.error, 'Email atau kata sandi tidak valid')
  }

  const user = await fetchCurrentProfileOrThrow()
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    await authClient.signOut()
    throw new ApiError(
      403,
      wrongRoleMessage ?? 'Akun ini tidak memiliki akses ke portal ini.',
      'FORBIDDEN'
    )
  }

  await setSessionRoleCookies(user.role)
  return { user, requiresEmailVerification: false }
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      await resetPreviousSessionBeforeSwitch(queryClient)
      return signInWithRole(credentials)
    },
    onSuccess: (data) => {
      if (!data.user) return
      useAuthStore.getState().clearRegisterDraft()
      syncAuthUserCache(queryClient, data.user)
    },
  })
}

export function useLoginFarmer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      await resetPreviousSessionBeforeSwitch(queryClient)
      return signInWithRole(
        credentials,
        ['farmer', 'buyer'],
        'Akun ini terdaftar sebagai Administrator. Silakan masuk melalui halaman Masuk Admin.'
      )
    },
    onSuccess: (data) => {
      if (!data.user) return
      if (data.user.role === 'farmer') {
        useFarmerOnboardingStore.getState().resetDraft()
        queryClient.invalidateQueries({ queryKey: queryKeys.verifications.farmerStatus })
      }
      syncAuthUserCache(queryClient, data.user)
    },
  })
}

export function useLoginAdmin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (credentials: LoginRequest) => {
      await resetPreviousSessionBeforeSwitch(queryClient)
      return signInWithRole(credentials, ['admin'], 'Akun ini bukan akun administrator.')
    },
    onSuccess: (data) => {
      if (!data.user) return
      syncAuthUserCache(queryClient, data.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats() })
    },
  })
}

type RegisterResult =
  | { user: User; requiresEmailVerification: false }
  | { user: null; requiresEmailVerification: true; email: string }

export function useRegisterBuyer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: BuyerRegisterRequest): Promise<RegisterResult> => {
      await resetPreviousSessionBeforeSwitch(queryClient)
      const result = await authClient.signUp.email({
        name: payload.name,
        email: payload.email,
        password: payload.password,
      })
      if (result.error) {
        throw normalizeAuthError(result.error, 'Gagal mendaftarkan akun pembeli')
      }

      if (!result.data?.token || result.data?.user?.emailVerified === false) {
        return {
          user: null,
          requiresEmailVerification: true,
          email: result.data?.user?.email ?? payload.email,
        }
      }

      const user = await fetchCurrentProfileOrThrow()
      await setSessionRoleCookies(user.role)
      return { user, requiresEmailVerification: false }
    },
    onSuccess: (data) => {
      if (data.user) {
        syncAuthUserCache(queryClient, data.user)
      }
    },
  })
}

export function useRegisterFarmerAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: {
      name?: string
      email: string
      password: string
      mode?: 'register' | 'existing'
    }): Promise<RegisterResult> => {
      await resetPreviousSessionBeforeSwitch(queryClient)
      if (payload.mode === 'existing') {
        const signInResult = await authClient.signIn.email({
          email: payload.email,
          password: payload.password,
        })
        if (signInResult.error) {
          if (isEmailNotVerifiedError(signInResult.error)) {
            return {
              user: null,
              requiresEmailVerification: true,
              email: payload.email.trim(),
            }
          }
          throw normalizeAuthError(
            signInResult.error,
            'Email atau kata sandi akun PanganTani tidak sesuai'
          )
        }
      } else {
        const signUpResult = await authClient.signUp.email({
          name: payload.name?.trim() || 'Mitra Petani',
          email: payload.email,
          password: payload.password,
        })
        if (signUpResult.error) {
          const errCode = (signUpResult.error as { code?: string }).code ?? ''
          const errMsg = signUpResult.error.message ?? ''
          const isAlreadyExists =
            errCode === 'USER_ALREADY_EXISTS' || /already exists|sudah terdaftar/i.test(errMsg)

          if (!isAlreadyExists) {
            throw normalizeAuthError(signUpResult.error, 'Gagal membuat akun petani')
          }

          const signInResult = await authClient.signIn.email({
            email: payload.email,
            password: payload.password,
          })
          if (signInResult.error) {
            if (isEmailNotVerifiedError(signInResult.error)) {
              return {
                user: null,
                requiresEmailVerification: true,
                email: payload.email.trim(),
              }
            }
            throw new ApiError(
              409,
              'Email ini sudah terdaftar sebagai akun PanganTani. Pindah ke tab "Sudah Punya Akun Pembeli" dan masukkan kata sandi akun Anda.',
              'EMAIL_ALREADY_EXISTS'
            )
          }
        } else if (!signUpResult.data?.token || signUpResult.data?.user?.emailVerified === false) {
          return {
            user: null,
            requiresEmailVerification: true,
            email: signUpResult.data?.user?.email ?? payload.email,
          }
        }
      }

      const user = await fetchCurrentProfileOrThrow()
      if (user.role === 'admin') {
        await authClient.signOut()
        throw new ApiError(
          403,
          'Akun administrator tidak dapat didaftarkan sebagai petani.',
          'FORBIDDEN'
        )
      }
      await setSessionRoleCookies(user.role)
      return { user, requiresEmailVerification: false }
    },
    onSuccess: (data) => {
      if (data.user) {
        syncAuthUserCache(queryClient, data.user)
      }
    },
  })
}

export function useRegisterFarmer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: FarmerRegisterRequest) => {
      const storeUser = useAuthStore.getState().user
      const existingUser =
        storeUser ??
        (await apiClient<User | null>('/api/auth/me', AuthMeResponseSchema, {
          silentStatuses: [401, 404],
        }).catch(() => null))
      const isSameSessionUser =
        existingUser && existingUser.email.toLowerCase() === payload.email.toLowerCase()

      if (!isSameSessionUser) {
        if (!payload.password) {
          throw new Error('Sesi akun tidak ditemukan. Silakan masuk kembali untuk melanjutkan.')
        }
        await resetPreviousSessionBeforeSwitch(queryClient)
        const signUpResult = await authClient.signUp.email({
          name: payload.name,
          email: payload.email,
          password: payload.password,
        })
        if (signUpResult.error) {
          throw normalizeAuthError(signUpResult.error, 'Gagal mendaftarkan akun petani')
        }
      }

      const customCommodity = payload.customCommodity?.trim()
      const commodities: string[] = [
        ...payload.primaryCommodities.filter((item) => item !== 'lainnya' || !customCommodity),
        ...(payload.primaryCommodities.includes('lainnya') && customCommodity
          ? [customCommodity]
          : []),
      ]

      const data = await apiClient<{ token?: string; user: User }>(
        '/api/auth/register-farmer',
        AuthSessionResponseSchema,
        {
          method: 'POST',
          body: JSON.stringify({
            name: payload.name,
            farmerType: payload.farmerType === 'poktan' ? 'farmer_group' : payload.farmerType,
            farmName: payload.farmName,
            commodities: commodities.length > 0 ? commodities : payload.primaryCommodities,
            phone: payload.phone,
            areaName: payload.areaName,
            fullAddress: payload.fullAddress,
            latitude: payload.latitude,
            longitude: payload.longitude,
            pickupNotes: payload.pickupNotes,
            bankName: payload.bankAccount.bankName,
            accountNumber: payload.bankAccount.accountNumber,
            accountHolderName: payload.bankAccount.accountHolderName,
            idCardNumber: payload.idCardNumber,
            identityObjectKey: payload.identityDocument.name,
            farmObjectKey: payload.farmDocument.name,
          }),
        }
      )
      await setSessionRoleCookies(data.user.role, data.token)
      return data
    },
    onSuccess: (data) => {
      syncAuthUserCache(queryClient, data.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.verifications.farmerStatus })
    },
  })
}

export function useSaveBuyerAddress() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SaveBuyerAddressRequest) =>
      apiClient<User>('/api/profile/addresses', UserSchema, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updatedUser) => {
      syncAuthUserCache(queryClient, updatedUser)
    },
  })
}

export function useDeleteBuyerAddress() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (addressId: string) =>
      apiClient<User>(`/api/profile/addresses/${encodeURIComponent(addressId)}`, UserSchema, {
        method: 'DELETE',
      }),
    onSuccess: (updatedUser) => {
      syncAuthUserCache(queryClient, updatedUser)
    },
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: UpdateProfileRequest) =>
      apiClient<User>('/api/profile', UserSchema, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updatedUser) => {
      syncAuthUserCache(queryClient, updatedUser)
      queryClient.invalidateQueries({ queryKey: queryKeys.profile.detail })
    },
  })
}

export function useVerifyPhone() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: VerifyPhoneRequest) =>
      apiClient<User>('/api/profile/verify-phone', UserSchema, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (updatedUser) => {
      syncAuthUserCache(queryClient, updatedUser)
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      await authClient.signOut().catch(() => undefined)
      await clearSessionRoleCookies().catch(() => undefined)
      return { success: true }
    },
    onSettled: () => {
      clearSensitiveClientState(queryClient)
    },
  })
}

export function useSwitchPreviewRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (role: UserRole) => {
      if (!isAuthRelaxed()) {
        throw new ApiError(
          403,
          'Pengalih peran pratinjau tidak tersedia pada mode autentikasi ketat',
          'FORBIDDEN'
        )
      }
      const parsed = UserRoleSchema.parse(role)
      const data = await apiClient<{ user: User }>(
        '/api/auth/preview-role',
        z.object({ user: UserSchema }),
        {
          method: 'POST',
          body: JSON.stringify({ role: parsed }),
        }
      )
      await setPreviewRoleCookie(data.user.role)
      await setSessionRoleCookies(data.user.role, 'preview-session')
      return data
    },
    onSuccess: (data) => {
      syncAuthUserCache(queryClient, data.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats() })
    },
  })
}

export {
  useConfirmPasswordReset,
  useRequestPasswordReset,
  useResendVerificationEmail,
  useSendEmailOtp,
  useVerifyEmailOtp,
  useVerifyEmailUrl,
} from '@/hooks/api/use-auth-verification'
