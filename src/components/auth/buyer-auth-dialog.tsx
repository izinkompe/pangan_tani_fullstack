'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { sanitizeCallbackUrl } from '@/lib/auth/rbac'

interface BuyerAuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAuthenticated?: () => void
  defaultTab?: 'login' | 'register'
}

export function BuyerAuthDialog({
  open,
  onOpenChange,
  defaultTab = 'login',
}: BuyerAuthDialogProps) {
  const router = useRouter()

  useEffect(() => {
    if (!open) return
    onOpenChange(false)
    const targetBase = defaultTab === 'register' ? '/daftar' : '/masuk'
    const currentPath =
      typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/'
    const nextUrl = sanitizeCallbackUrl(currentPath, '/')
    router.push(`${targetBase}?next=${encodeURIComponent(nextUrl)}`)
  }, [open, defaultTab, router, onOpenChange])

  return null
}
