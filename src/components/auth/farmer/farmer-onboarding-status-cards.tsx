'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FarmerAuthShell } from '@/components/auth/farmer/farmer-auth-shell'

export function FarmerAlreadyRegisteredCard({ email }: { email: string }) {
  const router = useRouter()

  return (
    <FarmerAuthShell width='narrow'>
      <Card className='w-full'>
        <CardHeader className='text-center'>
          <div className='mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary'>
            <CheckCircle2 className='size-6' aria-hidden='true' />
          </div>
          <CardTitle className='type-h2 font-semibold'>
            Akun Anda sudah terdaftar sebagai Mitra Petani
          </CardTitle>
          <CardDescription className='text-base leading-relaxed'>
            Akun <span className='font-medium text-foreground'>{email}</span> sudah memiliki akses
            Dasbor Petani.
          </CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-3'>
          <Button
            type='button'
            size='lg'
            className='w-full rounded-full'
            onClick={() => {
              router.push('/dashboard')
              router.refresh()
            }}
          >
            Buka Dasbor Petani
          </Button>
          <Button
            variant='outline'
            size='lg'
            className='w-full rounded-full'
            nativeButton={false}
            render={<Link href='/' />}
          >
            Kembali ke Pasar Panen
          </Button>
        </CardContent>
      </Card>
    </FarmerAuthShell>
  )
}

export function FarmerAdminBlockedCard() {
  return (
    <FarmerAuthShell width='narrow'>
      <Card className='w-full'>
        <CardHeader className='text-center'>
          <div className='mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive'>
            <ShieldAlert className='size-6' aria-hidden='true' />
          </div>
          <CardTitle className='type-h2 font-semibold'>
            Akun Administrator tidak dapat mendaftar sebagai petani
          </CardTitle>
          <CardDescription className='text-base leading-relaxed'>
            Gunakan akun pribadi terpisah jika ingin mendaftarkan kebun sebagai Mitra Petani.
          </CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-3'>
          <Button
            size='lg'
            className='w-full rounded-full'
            nativeButton={false}
            render={<Link href='/dashboard/admin' />}
          >
            Kembali ke Dasbor Admin
          </Button>
        </CardContent>
      </Card>
    </FarmerAuthShell>
  )
}

export function FarmerOnboardingNotices({
  resumeNotice,
  upgradeNotice,
  buyerEmail,
}: {
  resumeNotice: boolean
  upgradeNotice: boolean
  buyerEmail?: string
}) {
  if (resumeNotice) {
    return (
      <Alert>
        <AlertCircle />
        <AlertTitle>Melanjutkan pendaftaran petani</AlertTitle>
        <AlertDescription>
          Akun Anda sudah aktif. Lengkapi data usaha tani dan verifikasi berikut sebelum masuk ke
          Dasbor Petani.
        </AlertDescription>
      </Alert>
    )
  }

  if (upgradeNotice && buyerEmail) {
    return (
      <Alert>
        <CheckCircle2 />
        <AlertTitle>Terhubung ke akun Pembeli ({buyerEmail})</AlertTitle>
        <AlertDescription className='flex flex-col gap-2'>
          <span>
            Email dan kata sandi akun PanganTani Anda tetap sama. Lengkapi data kebun berikut untuk
            mengaktifkan peran Mitra Petani.
          </span>
          <Link
            href='/'
            className='w-fit font-medium text-primary underline underline-offset-4 hover:opacity-80'
          >
            Kembali ke Pasar Panen
          </Link>
        </AlertDescription>
      </Alert>
    )
  }

  return null
}
