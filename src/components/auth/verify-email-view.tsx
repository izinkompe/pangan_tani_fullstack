'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { AlertCircle, CheckCircle2, Lock, MailCheck, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  useCurrentUser,
  useResendVerificationEmail,
  useSendEmailOtp,
  useVerifyEmailOtp,
  useVerifyEmailUrl,
} from '@/hooks/api/use-auth'
import { useHydrated } from '@/hooks/use-hydrated'
import { maskEmailAddress } from '@/lib/auth/mask-email'
import { getDefaultDashboardPath, sanitizeCallbackUrl } from '@/lib/auth/rbac'

const RESEND_COOLDOWN_SECONDS = 60

export function VerifyEmailView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isHydrated = useHydrated()
  const { data: currentUser, isPending: isAuthPending, isError, error, refetch } = useCurrentUser()
  const verificationUrl = searchParams.get('verification_url')
  const emailParam = searchParams.get('email')?.trim() || ''
  const activeEmail = currentUser?.email || emailParam
  const [otpCode, setOtpCode] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const attemptedUrlRef = useRef<string | null>(null)

  const verifyUrl = useVerifyEmailUrl()
  const resendLink = useResendVerificationEmail()
  const sendOtp = useSendEmailOtp()
  const verifyOtp = useVerifyEmailOtp()

  const isAlreadyVerified = Boolean(
    currentUser && (currentUser.isEmailVerified === true || currentUser.emailVerifiedAt)
  )
  const targetHome = getDefaultDashboardPath(currentUser?.role)
  const nextTarget = sanitizeCallbackUrl(searchParams.get('next'), targetHome)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => {
      window.clearInterval(timer)
    }
  }, [resendCooldown])

  useEffect(() => {
    if (!isHydrated || isAuthPending || !isAlreadyVerified) return
    router.replace(nextTarget)
  }, [isHydrated, isAuthPending, isAlreadyVerified, nextTarget, router])

  useEffect(() => {
    if (!isHydrated || isAuthPending || !currentUser || isAlreadyVerified) return
    if (verificationUrl && attemptedUrlRef.current !== verificationUrl) {
      attemptedUrlRef.current = verificationUrl
      verifyUrl.mutate(verificationUrl)
    }
  }, [isHydrated, isAuthPending, currentUser, isAlreadyVerified, verificationUrl, verifyUrl])

  if (!isHydrated || isAuthPending) {
    return <Skeleton className='mx-auto my-12 h-80 w-full max-w-md' />
  }

  if (isError) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Terjadi kesalahan saat memverifikasi sesi akun Anda.'

    return (
      <div className='container mx-auto flex min-h-[70dvh] max-w-md items-center justify-center px-4 py-12'>
        <Card className='w-full border-destructive/30'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-xl'>
              <AlertCircle className='size-5 text-destructive' />
              Verifikasi sesi gagal
            </CardTitle>
            <CardDescription>{message}</CardDescription>
          </CardHeader>
          <CardContent className='flex flex-wrap gap-2'>
            <Button
              type='button'
              onClick={() => {
                void refetch()
              }}
            >
              <RefreshCw className='mr-2 size-4' />
              Coba Lagi
            </Button>
            <Button variant='outline' nativeButton={false} render={<Link href='/' />}>
              Beranda
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!currentUser && !activeEmail) {
    const currentPath = verificationUrl
      ? `/verify-email?verification_url=${encodeURIComponent(verificationUrl)}`
      : '/verify-email'
    const encodedNext = encodeURIComponent(currentPath)

    return (
      <div className='container mx-auto flex min-h-[70dvh] max-w-md items-center justify-center px-4 py-12'>
        <Card className='w-full'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-xl'>
              <Lock className='size-5 text-primary' />
              Masuk untuk verifikasi email
            </CardTitle>
            <CardDescription>
              Silakan masuk terlebih dahulu sebelum memverifikasi alamat email akun PanganTani Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className='flex flex-wrap gap-2'>
            <Button nativeButton={false} render={<Link href={`/masuk?next=${encodedNext}`} />}>
              Masuk Pembeli
            </Button>
            <Button
              variant='outline'
              nativeButton={false}
              render={<Link href={`/masuk-petani?next=${encodedNext}`} />}
            >
              Masuk Petani
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isAlreadyVerified) {
    return (
      <div className='container mx-auto flex min-h-[70dvh] max-w-md items-center justify-center px-4 py-12'>
        <Card className='w-full'>
          <CardHeader>
            <CardTitle className='flex items-center gap-2 text-xl'>
              <CheckCircle2 className='size-5 text-primary' />
              Email sudah terverifikasi
            </CardTitle>
            <CardDescription>
              Email akun Anda sudah terverifikasi. Mengalihkan ke halaman berikutnya...
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button type='button' className='w-full' onClick={() => router.replace(nextTarget)}>
              Lanjutkan
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isVerified = verifyUrl.isSuccess || verifyOtp.isSuccess
  const maskedEmail = maskEmailAddress(activeEmail)

  function handleSendOtp() {
    if (!activeEmail || resendCooldown > 0) return
    sendOtp.mutate(
      { email: activeEmail },
      {
        onSuccess: () => {
          setResendCooldown(RESEND_COOLDOWN_SECONDS)
        },
      }
    )
  }

  function handleResendLink() {
    if (!activeEmail || resendCooldown > 0) return
    resendLink.mutate(
      {
        email: activeEmail,
        callbackURL:
          nextTarget === targetHome
            ? '/verify-email'
            : `/verify-email?next=${encodeURIComponent(nextTarget)}`,
      },
      {
        onSuccess: () => {
          setResendCooldown(RESEND_COOLDOWN_SECONDS)
        },
      }
    )
  }

  return (
    <div className='container mx-auto flex min-h-[70dvh] max-w-md items-center justify-center px-4 py-12'>
      <Card className='w-full'>
        <CardHeader>
          <CardTitle className='flex items-center gap-2 text-xl'>
            <MailCheck className='size-5 text-primary' />
            Verifikasi Email Anda
          </CardTitle>
          <CardDescription>
            Masukkan kode 6 digit yang dikirim ke{' '}
            <span className='font-medium text-foreground'>{maskedEmail}</span> untuk mengaktifkan
            akun PanganTani.
          </CardDescription>
        </CardHeader>
        <CardContent className='flex flex-col gap-4'>
          {verifyUrl.isPending && (
            <div className='flex items-center gap-2 text-sm text-muted-foreground'>
              <Spinner className='size-4' />
              Memverifikasi tautan email Anda...
            </div>
          )}

          {isVerified && (
            <Alert>
              <CheckCircle2 className='size-4' />
              <AlertTitle>Email berhasil diverifikasi</AlertTitle>
              <AlertDescription className='flex flex-col gap-3'>
                <p>Akun Anda kini aktif dan siap digunakan.</p>
                <Button type='button' className='w-full' onClick={() => router.replace(nextTarget)}>
                  Lanjutkan
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {verifyUrl.isError && (
            <Alert variant='destructive'>
              <AlertCircle className='size-4' />
              <AlertTitle>Verifikasi tautan gagal</AlertTitle>
              <AlertDescription>{verifyUrl.error.message}</AlertDescription>
            </Alert>
          )}

          {!isVerified && (
            <>
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault()
                  if (otpCode.length !== 6 || verifyOtp.isPending) return
                  verifyOtp.mutate(
                    { email: activeEmail, code: otpCode },
                    {
                      onSuccess: () => {
                        void refetch()
                      },
                    }
                  )
                }}
                className='flex flex-col gap-3'
              >
                <Label htmlFor='email-otp-code'>Kode OTP 6 Digit</Label>
                <p id='email-otp-hint' className='text-sm text-muted-foreground'>
                  Masukkan 6 digit angka dari email Anda. Mendukung tempel (paste) langsung.
                </p>
                <div className='flex flex-col items-center gap-3'>
                  <InputOTP
                    id='email-otp-code'
                    name='otp'
                    required
                    maxLength={6}
                    pattern={REGEXP_ONLY_DIGITS}
                    value={otpCode}
                    onChange={(value) => setOtpCode(value.replace(/\D/g, '').slice(0, 6))}
                    aria-describedby={
                      verifyOtp.isError ? 'email-otp-hint email-otp-error' : 'email-otp-hint'
                    }
                    aria-invalid={verifyOtp.isError || undefined}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                  <Button
                    type='submit'
                    className='w-full'
                    disabled={otpCode.length !== 6 || verifyOtp.isPending}
                  >
                    {verifyOtp.isPending && <Spinner className='mr-2 size-4' />}
                    {verifyOtp.isPending ? 'Memeriksa...' : 'Verifikasi Email'}
                  </Button>
                </div>
                {verifyOtp.isError && (
                  <Alert id='email-otp-error' variant='destructive'>
                    <AlertCircle className='size-4' />
                    <AlertDescription>{verifyOtp.error.message}</AlertDescription>
                  </Alert>
                )}
              </form>

              {sendOtp.isSuccess && (
                <Alert>
                  <CheckCircle2 className='size-4' />
                  <AlertDescription>
                    Kode OTP telah dikirim ke {maskedEmail}. Berlaku selama 5 menit.
                  </AlertDescription>
                </Alert>
              )}
              {sendOtp.isError && (
                <Alert variant='destructive'>
                  <AlertCircle className='size-4' />
                  <AlertDescription>{sendOtp.error.message}</AlertDescription>
                </Alert>
              )}
              {resendLink.isSuccess && (
                <Alert>
                  <CheckCircle2 className='size-4' />
                  <AlertDescription>
                    Tautan verifikasi baru telah dikirim ke {maskedEmail}.
                  </AlertDescription>
                </Alert>
              )}
              {resendLink.isError && (
                <Alert variant='destructive'>
                  <AlertCircle className='size-4' />
                  <AlertDescription>{resendLink.error.message}</AlertDescription>
                </Alert>
              )}

              <div className='flex flex-col gap-2 pt-2'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={sendOtp.isPending || resendCooldown > 0}
                  onClick={handleSendOtp}
                >
                  {sendOtp.isPending
                    ? 'Mengirim OTP...'
                    : resendCooldown > 0
                      ? `Kirim Ulang OTP (${resendCooldown} dtk)`
                      : 'Kirim Kode OTP ke Email'}
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  disabled={resendLink.isPending || resendCooldown > 0}
                  onClick={handleResendLink}
                >
                  <RefreshCw className='mr-2 size-4' />
                  {resendLink.isPending
                    ? 'Mengirim ulang...'
                    : resendCooldown > 0
                      ? `Kirim Ulang Tautan (${resendCooldown} dtk)`
                      : 'Kirim Ulang Tautan Verifikasi'}
                </Button>
              </div>

              <p className='text-center text-xs text-muted-foreground'>
                Periksa folder spam atau promosi apabila email verifikasi belum diterima.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
