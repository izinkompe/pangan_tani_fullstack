'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from '@tanstack/react-form'
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { FarmerAuthShell } from '@/components/auth/farmer/farmer-auth-shell'
import { getFieldErrorMessages } from '@/components/auth/farmer/farmer-form-helpers'
import { useCurrentUser, useLoginFarmer, useLogout } from '@/hooks/api/use-auth'
import { buildVerifyEmailHref, isUserEmailUnverified } from '@/lib/auth/email-verification'
import { sanitizeCallbackUrl } from '@/lib/auth/rbac'
import { setSessionRoleCookies } from '@/lib/auth/session-cookies'
import { LoginRequestSchema } from '@/types/api/auth'

export function FarmerLoginForm() {
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: currentUser } = useCurrentUser()
  const loginMutation = useLoginFarmer()
  const logoutMutation = useLogout()
  const nextPath = sanitizeCallbackUrl(searchParams.get('next'), '/dashboard')

  useEffect(() => {
    if (!currentUser) return
    if (isUserEmailUnverified(currentUser)) {
      const postVerifyTarget =
        currentUser.role === 'buyer'
          ? '/daftar-petani?upgrade=1'
          : currentUser.onboardingCompleted === false
            ? '/daftar-petani?lanjut=1'
            : nextPath
      router.replace(buildVerifyEmailHref({ email: currentUser.email, next: postVerifyTarget }))
      return
    }
    if (currentUser.role === 'farmer') {
      void setSessionRoleCookies('farmer').then(() => {
        const target =
          currentUser.onboardingCompleted === false ? '/daftar-petani?lanjut=1' : nextPath
        router.replace(target)
        router.refresh()
      })
    }
  }, [currentUser, nextPath, router])

  const form = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
    validators: {
      onSubmit: LoginRequestSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const response = await loginMutation.mutateAsync(value)
        if (response.requiresEmailVerification) {
          router.push(buildVerifyEmailHref({ email: response.email, next: nextPath }))
          return
        }
        const postVerifyTarget =
          response.user.role === 'buyer'
            ? '/daftar-petani?upgrade=1'
            : response.user.onboardingCompleted === false
              ? '/daftar-petani?lanjut=1'
              : nextPath

        if (isUserEmailUnverified(response.user)) {
          router.push(buildVerifyEmailHref({ email: response.user.email, next: postVerifyTarget }))
          return
        }
        if (response.user.role === 'buyer') {
          router.push('/daftar-petani?upgrade=1')
          router.refresh()
          return
        }
        if (response.user.onboardingCompleted === false) {
          router.push('/daftar-petani?lanjut=1')
          router.refresh()
          return
        }
        router.push(nextPath)
        router.refresh()
      } catch {
        return
      }
    },
  })

  if (currentUser && !isUserEmailUnverified(currentUser) && currentUser.role === 'buyer') {
    return (
      <FarmerAuthShell width='narrow'>
        <Card className='w-full'>
          <CardHeader className='text-center'>
            <div className='mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary'>
              <CheckCircle2 className='size-6' aria-hidden='true' />
            </div>
            <CardTitle className='type-h2 font-semibold'>
              Anda sudah masuk sebagai Pembeli
            </CardTitle>
            <CardDescription className='text-base leading-relaxed'>
              Akun <span className='font-medium text-foreground'>{currentUser.email}</span> sudah
              aktif. Email dan kata sandi akun Pembeli dan Petani sama — lengkapi profil usaha tani
              untuk membuka Dasbor Petani.
            </CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-3'>
            <Button
              type='button'
              size='lg'
              className='w-full rounded-full'
              onClick={() => {
                router.push('/daftar-petani?upgrade=1')
              }}
            >
              Lanjutkan Daftar Jadi Petani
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
            <Button
              type='button'
              variant='ghost'
              className='w-full rounded-full text-muted-foreground'
              disabled={logoutMutation.isPending}
              onClick={() => {
                logoutMutation.mutate()
              }}
            >
              {logoutMutation.isPending ? 'Keluar...' : 'Keluar untuk masuk akun lain'}
            </Button>
          </CardContent>
        </Card>
      </FarmerAuthShell>
    )
  }

  return (
    <FarmerAuthShell width='narrow'>
      <div className='flex flex-col gap-6 pt-2'>
        <div className='flex flex-col gap-2 text-center'>
          <h1 className='type-h1 font-semibold text-foreground'>Masuk ke Akun Mitra Petani</h1>
          <p className='text-base leading-relaxed text-muted-foreground'>
            Gunakan email dan kata sandi akun PanganTani Anda (termasuk akun pembeli yang sudah
            terdaftar) untuk mengelola hasil panen dan pesanan.
          </p>
        </div>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
          className='flex flex-col gap-6'
        >
          {loginMutation.isError && (
            <Alert variant='destructive'>
              <AlertCircle />
              <AlertDescription>{loginMutation.error.message}</AlertDescription>
            </Alert>
          )}

          <FieldGroup>
            <form.Field name='email'>
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor='farmer-login-email'>Alamat email</FieldLabel>
                    <Input
                      id='farmer-login-email'
                      name={field.name}
                      type='email'
                      autoComplete='username'
                      spellCheck={false}
                      autoCorrect='off'
                      autoCapitalize='none'
                      enterKeyHint='next'
                      placeholder='Contoh: joko@suburmakmur.id'
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid || undefined}
                    />
                    {isInvalid && <FieldError errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name='password'>
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <div className='flex items-center justify-between gap-2'>
                      <FieldLabel htmlFor='farmer-login-password'>Kata sandi</FieldLabel>
                      <Link
                        href='/bantuan'
                        className='inline-flex min-h-10 items-center rounded-sm px-1 text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                      >
                        Lupa kata sandi?
                      </Link>
                    </div>
                    <InputGroup>
                      <InputGroupInput
                        id='farmer-login-password'
                        name={field.name}
                        type={showPassword ? 'text' : 'password'}
                        autoComplete='current-password'
                        enterKeyHint='done'
                        placeholder='Masukkan kata sandi Anda'
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={isInvalid || undefined}
                      />
                      <InputGroupAddon align='inline-end'>
                        <InputGroupButton
                          type='button'
                          size='icon-sm'
                          aria-pressed={showPassword}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                          onClick={() => setShowPassword((prev) => !prev)}
                        >
                          {showPassword ? <EyeOff /> : <Eye />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldDescription>
                      Ketuk ikon mata di kanan kolom jika ingin melihat tulisan kata sandi.
                    </FieldDescription>
                    {isInvalid && <FieldError errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>
          </FieldGroup>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => {
              const isPending = isSubmitting || loginMutation.isPending
              return (
                <Button
                  type='submit'
                  size='lg'
                  className='w-full rounded-full'
                  disabled={isPending}
                >
                  {isPending && <Spinner data-icon='inline-start' />}
                  <span>{isPending ? 'Sedang masuk...' : 'Masuk ke Akun Petani'}</span>
                </Button>
              )
            }}
          </form.Subscribe>
        </form>

        <div className='flex flex-col items-center gap-1 pt-2 text-center text-base text-muted-foreground'>
          <p>Baru pertama kali ingin berjualan hasil panen di PanganTani?</p>
          <Link
            href='/daftar-petani'
            className='inline-flex min-h-10 items-center rounded-sm px-2 font-medium text-primary underline underline-offset-4 transition-opacity pointer-coarse:min-h-11 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          >
            Daftar jadi petani sekarang
          </Link>
          <Link
            href='/masuk-admin'
            className='inline-flex min-h-10 items-center rounded-sm px-2 text-sm text-muted-foreground underline underline-offset-4 transition-colors pointer-coarse:min-h-11 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          >
            Masuk sebagai Admin Operasional
          </Link>
        </div>
      </div>
    </FarmerAuthShell>
  )
}
