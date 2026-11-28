import { Suspense, type ReactNode } from 'react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { AccountShell } from '@/components/account/account-shell'
import { isNeonAuthConfigured } from '@/lib/auth/auth'
import { isAuthRelaxed } from '@/lib/auth/rbac'
import { buildNoIndexMetadata } from '@/lib/seo'
import { getServerSession } from '@/lib/server/http/auth-guard'

export const metadata: Metadata = buildNoIndexMetadata({
  title: 'Akun & Profil',
  description: 'Kelola pesanan, data profil, alamat, transaksi, dan pengaturan akun PanganTani.',
})

async function AccountSessionGuard({ children }: { children: ReactNode }) {
  await connection()
  if (isNeonAuthConfigured() && !isAuthRelaxed()) {
    const session = await getServerSession()
    if (!session) {
      redirect('/masuk')
    }
  }
  return <AccountShell>{children}</AccountShell>
}

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className='min-h-screen bg-background' />}>
      <AccountSessionGuard>{children}</AccountSessionGuard>
    </Suspense>
  )
}
