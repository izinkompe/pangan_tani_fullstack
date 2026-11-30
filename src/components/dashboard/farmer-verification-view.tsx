'use client'

import { AlertCircle } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { useFarmerVerification } from '@/hooks/api/use-farmer-verification'
import { DashboardPageHeader } from './dashboard-page-header'
import { FarmerVerificationProgress } from './farmer/farmer-verification-progress'

export function FarmerVerificationView() {
  const { data, isLoading, error } = useFarmerVerification()

  return (
    <div className='flex flex-col gap-6'>
      <DashboardPageHeader
        title='Verifikasi Akun Petani'
        subtitle='Pantau progres pemeriksaan berkas dan kirim revisi parsial jika diminta Admin.'
      />

      {isLoading ? (
        <Skeleton className='h-72 w-full max-w-4xl' />
      ) : error || !data ? (
        <Alert variant='destructive' className='max-w-4xl'>
          <AlertCircle className='size-4' />
          <AlertTitle>Data verifikasi belum tersedia</AlertTitle>
          <AlertDescription>
            {error?.message ?? 'Silakan lengkapi pendaftaran akun petani terlebih dahulu.'}
          </AlertDescription>
        </Alert>
      ) : (
        <div className='max-w-4xl'>
          <FarmerVerificationProgress detail={data} />
        </div>
      )}
    </div>
  )
}
