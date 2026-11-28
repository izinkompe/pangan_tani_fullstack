'use client'

import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { useHydrated } from '@/hooks/use-hydrated'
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
  type ForgotPasswordRequest,
  type ResetPasswordRequest,
  type SaveBuyerAddressRequest,
  type UpdateProfileRequest,
  type User,
  type UserRole,
  type VerifyEmailOtpRequest,
  type VerifyPhoneRequest,
} from '@/types/api/auth'
import { useAuthStore } from '@/stores/use-auth-store'
import { useCheckoutStore } from '@/stores/use-checkout-store'
import { useFarmerOnboardingStore } from '@/stores/use-farmer-onboarding-store'

function syncAuthUserCache(queryClient: QueryClient, user: User | null) {
  setCachedAuthUser(user)
  useAuthStore.getState().setUser(user)
  queryClient.setQueryData(queryKeys.auth.me, user)
  queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
}

function clearSensitiveClientState(queryClient: QueryClient) {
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

async function signInWithRole(
  credentials: LoginRequest,
  requiredRole?: UserRole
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
  if (requiredRole && user.role !== requiredRole) {
    await authClient.signOut()
    throw new ApiError(
      403,
      `Akun ini bukan akun ${requiredRole === 'admin' ? 'administrator' : 'petani'}.`,
      'FORBIDDEN'
    )
  }

  await setSessionRoleCookies(user.role)
  return { user, requiresEmailVerification: false }
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: LoginRequest) => signInWithRole(credentials),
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
    mutationFn: (credentials: LoginRequest) => signInWithRole(credentials, 'farmer'),
    onSuccess: (data) => {
      if (!data.user) return
      useFarmerOnboardingStore.getState().resetDraft()
      syncAuthUserCache(queryClient, data.user)
      queryClient.invalidateQueries({ queryKey: queryKeys.verifications.farmerStatus })
    },
  })
}

export function useLoginAdmin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: LoginRequest) => signInWithRole(credentials, 'admin'),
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
      name: string
      email: string
      password: string
    }): Promise<RegisterResult> => {
      const signUpResult = await authClient.signUp.email({
        name: payload.name,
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
            'Email sudah terdaftar. Pastikan kata sandi akun Anda benar untuk melanjutkan pendaftaran petani.',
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

      const user = await fetchCurrentProfileOrThrow()
      if (user.role === 'admin') {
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
      const existingUser = useAuthStore.getState().user
      const isSameSessionUser =
        existingUser && existingUser.email.toLowerCase() === payload.email.toLowerCase()

      if (!isSameSessionUser) {
        if (!payload.password) {
          throw new Error('Kata sandi wajib diisi untuk pendaftaran akun baru')
        }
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
      await authClient.signOut()
      return { success: true }
    },
    onSettled: () => {
      void clearSessionRoleCookies()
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

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (payload: ForgotPasswordRequest) =>
      apiClient(
        '/api/auth/forgot-password',
        z.object({ success: z.literal(true), demoCode: z.string().optional() }),
        { method: 'POST', body: JSON.stringify(payload) }
      ),
  })
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: (payload: ResetPasswordRequest) =>
      apiClient('/api/auth/reset-password', z.object({ success: z.literal(true) }), {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          password_confirmation: payload.password_confirmation ?? payload.password,
        }),
      }),
  })
}

export function useVerifyEmailUrl() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (verificationUrl: string) => {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ verificationUrl }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new ApiError(
          response.status,
          data.message || 'Gagal memverifikasi email',
          'VERIFY_EMAIL_FAILED',
          data.details
        )
      }
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
    },
  })
}

export function useResendVerificationEmail() {
  return useMutation({
    mutationFn: async (payload?: { email?: string; callbackURL?: string }) => {
      const email = payload?.email ?? useAuthStore.getState().user?.email
      if (!email) {
        throw new ApiError(400, 'Alamat email tidak ditemukan', 'EMAIL_REQUIRED')
      }
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: payload?.callbackURL ?? '/verify-email',
      })
      if (result.error) {
        throw normalizeAuthError(result.error, 'Gagal mengirim ulang tautan verifikasi')
      }
      return { message: 'Tautan verifikasi baru telah dikirim ke email Anda.' }
    },
  })
}

export function useSendEmailOtp() {
  return useMutation({
    mutationFn: async (payload?: { email?: string }) => {
      const email = payload?.email ?? useAuthStore.getState().user?.email
      if (!email) {
        throw new ApiError(400, 'Alamat email tidak ditemukan', 'EMAIL_REQUIRED')
      }
      const result = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: 'email-verification',
      })
      if (result.error) {
        throw normalizeAuthError(result.error, 'Gagal mengirim kode OTP ke email')
      }
      return { message: 'Kode OTP telah dikirim ke email Anda.' }
    },
  })
}

export function useVerifyEmailOtp() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (payload: VerifyEmailOtpRequest & { email?: string }) => {
      const email = payload.email ?? useAuthStore.getState().user?.email
      if (!email) {
        throw new ApiError(400, 'Alamat email tidak ditemukan', 'EMAIL_REQUIRED')
      }
      const result = await authClient.emailOtp.verifyEmail({
        email,
        otp: payload.code,
      })
      if (result.error) {
        throw normalizeAuthError(result.error, 'Kode OTP tidak valid atau sudah kedaluwarsa')
      }

      const user = await apiClient<User | null>('/api/auth/me', AuthMeResponseSchema, {
        silentStatuses: [401, 404],
      }).catch(() => null)
      if (user) {
        await setSessionRoleCookies(user.role)
        syncAuthUserCache(queryClient, user)
      }

      return { message: 'Email berhasil diverifikasi', user }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
    },
  })
}
