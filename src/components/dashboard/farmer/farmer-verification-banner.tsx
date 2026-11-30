'use client'

import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { FarmerVerificationStatus } from '@/types/api/auth'

interface FarmerVerificationBannerProps {
  isVerified?: boolean
  verificationStatus?: FarmerVerificationStatus
  context?: 'overview' | 'offers' | 'needs-board'
}

const CONTEXT_COPY: Record<NonNullable<FarmerVerificationBannerProps['context']>, string> = {
  overview:
    'Anda sudah dapat mengatur toko, menambah kebun, dan menyimpan draf penawaran. Penerbitan penawaran dan tanggapan Papan Kebutuhan terbuka setelah akun disetujui Admin.',
  offers:
    'Anda dapat menyimpan draf penawaran sekarang. Tombol Terbitkan Penawaran terkunci sampai akun Anda disetujui Admin.',
  'needs-board':
    'Anda dapat menelusuri permintaan pembeli sekarang. Pengiriman tanggapan terkunci sampai akun Anda disetujui Admin.',
}

function getBannerHeading(status?: FarmerVerificationStatus): string {
  if (status === 'revision_needed' || status === 'revision_required') {
    return 'Berkas verifikasi perlu revisi'
  }
  if (status === 'rejected') {
    return 'Verifikasi akun ditolak — perbarui berkas'
  }
  if (status === 'under_review') {
    return 'Berkas verifikasi sedang ditinjau Admin'
  }
  return 'Menunggu verifikasi Admin'
}

export function FarmerVerificationBanner({
  isVerified,
  verificationStatus,
  context = 'overview',
}: FarmerVerificationBannerProps) {
  if (isVerified) {
    return null
  }

  const isActionNeeded =
    verificationStatus === 'revision_needed' ||
    verificationStatus === 'revision_required' ||
    verificationStatus === 'rejected'

  return (
    <Alert
      variant={isActionNeeded ? 'destructive' : 'default'}
      className={isActionNeeded ? undefined : 'border-border bg-muted/40'}
    >
      <ShieldAlert className='icon-md' aria-hidden='true' />
      <AlertTitle>{getBannerHeading(verificationStatus)}</AlertTitle>
      <AlertDescription className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <span>{CONTEXT_COPY[context]}</span>
        <Button
          size='sm'
          variant={isActionNeeded ? 'destructive' : 'outline'}
          nativeButton={false}
          render={<Link href='/dashboard/verifikasi' />}
          className='shrink-0 self-start sm:self-auto'
        >
          {isActionNeeded ? 'Revisi Berkas' : 'Status Verifikasi'}
        </Button>
      </AlertDescription>
    </Alert>
  )
}
