'use client'

import { createAuthClient, isAuthApiError, isAuthError } from '@neondatabase/auth/next'
import { ApiError } from '@/lib/api/errors'

export const authClient = createAuthClient()

export function normalizeAuthError(
  error: unknown,
  fallbackMessage = 'Autentikasi gagal'
): ApiError {
  if (error instanceof ApiError) {
    return error
  }
  if (isAuthApiError(error)) {
    return new ApiError(
      error.status ?? 400,
      error.message || fallbackMessage,
      error.code ?? 'AUTH_ERROR'
    )
  }
  if (isAuthError(error)) {
    return new ApiError(400, error.message || fallbackMessage, 'AUTH_ERROR')
  }
  if (error instanceof Error) {
    return new ApiError(500, error.message || fallbackMessage, 'AUTH_ERROR')
  }
  return new ApiError(500, fallbackMessage, 'AUTH_ERROR')
}
