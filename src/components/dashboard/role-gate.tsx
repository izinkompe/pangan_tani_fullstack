'use client'

import { ErrorPageShell } from '@/components/shared/error-page-shell'
import { hasPermission, type Permission } from '@/lib/auth/rbac'
import { resolveErrorPreset } from '@/lib/data/error-presets'
import type { UserRole } from '@/types/api/auth'

interface RoleGateProps {
  role: UserRole | null | undefined
  permission?: Permission
  allowedRoles?: ReadonlyArray<UserRole>
  fallback?: React.ReactNode
  children: React.ReactNode
}

export function RoleGate({
  role,
  permission,
  allowedRoles,
  fallback = null,
  children,
}: RoleGateProps) {
  if (!role) return <>{fallback}</>
  if (permission && !hasPermission(role, permission)) return <>{fallback}</>
  if (allowedRoles && !allowedRoles.includes(role)) return <>{fallback}</>
  return <>{children}</>
}

export function DashboardAccessDenied({
  roleLabel,
  homeHref = '/',
}: {
  roleLabel?: string
  homeHref?: string
}) {
  const description = roleLabel
    ? `Peran ${roleLabel} tidak memiliki izin untuk membuka area ini.`
    : 'Akun Anda tidak memiliki izin untuk membuka area ini.'

  const primaryAction =
    roleLabel === 'Pembeli'
      ? { label: 'Daftar Jadi Petani', href: '/daftar-petani?upgrade=1' }
      : roleLabel === 'Petani' || roleLabel === 'Admin'
        ? { label: 'Buka Ringkasan', href: '/dashboard' }
        : { label: 'Kembali ke Pasar Panen', href: homeHref }

  const secondaryAction =
    roleLabel === 'Pembeli' || roleLabel === 'Petani' || roleLabel === 'Admin'
      ? { label: 'Kembali ke Pasar Panen', href: homeHref }
      : undefined

  return (
    <ErrorPageShell
      variant='403'
      title='Akses ditolak'
      description={description}
      homeHref={homeHref}
      primaryAction={primaryAction}
      secondaryAction={secondaryAction}
    />
  )
}

export function DashboardAuthRequired({ nextPath }: { nextPath: string }) {
  const encodedNext = encodeURIComponent(nextPath)
  const farmerLoginHref = `/masuk-petani?next=${encodedNext}`
  const adminLoginHref = `/masuk-admin?next=${encodedNext}`

  return (
    <ErrorPageShell
      variant='401'
      title='Autentikasi diperlukan'
      description='Masuk dengan akun Petani atau Admin untuk mengakses dashboard pengelolaan.'
      primaryAction={{ label: 'Masuk Petani', href: farmerLoginHref }}
      secondaryAction={{ label: 'Masuk Admin', href: adminLoginHref }}
    />
  )
}

export function DashboardAuthError({
  error,
  nextPath,
  onRetry,
}: {
  error: unknown
  nextPath: string
  onRetry: () => void
}) {
  const encodedNext = encodeURIComponent(nextPath)
  const farmerLoginHref = `/masuk-petani?next=${encodedNext}`
  const message =
    error instanceof Error && error.message
      ? error.message
      : 'Terjadi kesalahan saat memverifikasi sesi akun Anda.'

  return (
    <ErrorPageShell
      variant={resolveErrorPreset(error)}
      title='Verifikasi sesi gagal'
      description={message}
      onRetry={onRetry}
      secondaryAction={{ label: 'Masuk Ulang', href: farmerLoginHref }}
    />
  )
}
