'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { apiClient } from '@/lib/api/client'
import { ApiError } from '@/lib/api/errors'
import { queryKeys } from '@/lib/api/query-keys'
import { authClient, normalizeAuthError } from '@/lib/auth/auth-client'
import { AuthMeResponseSchema } from '@/lib/auth/auth-response'
import { setSessionRoleCookies } from '@/lib/auth/session-cookies'
import { syncAuthUserCache } from '@/hooks/api/use-auth-cache'
import { useAuthStore } from '@/stores/use-auth-store'
import type {
  ForgotPasswordRequest,
  ResetPasswordRequest,
  User,
  VerifyEmailOtpRequest,
} from '@/types/api/auth'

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
      const user = await apiClient<User | null>('/api/auth/me', AuthMeResponseSchema, {
        silentStatuses: [401, 404],
      }).catch(() => null)
      if (user) {
        await setSessionRoleCookies(user.role)
        syncAuthUserCache(queryClient, user)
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
