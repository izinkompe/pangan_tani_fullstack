'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { FarmerStep3Values } from '@/types/api/auth'

export type FarmerAccountMode = 'register' | 'existing'

interface StepAccountInfoProps {
  accountMode: FarmerAccountMode
  onAccountModeChange: (mode: FarmerAccountMode) => void
  values: FarmerStep3Values
  errors: Partial<Record<keyof FarmerStep3Values, string>>
  submitError?: string
  submitErrorCode?: string
  isSubmitting?: boolean
  hasExistingSession?: boolean
  onChange: (next: Partial<FarmerStep3Values>) => void
  onBack?: () => void
  onNext: () => void
}

export function StepAccountInfo({
  accountMode,
  onAccountModeChange,
  values,
  errors,
  submitError,
  submitErrorCode,
  isSubmitting = false,
  hasExistingSession = false,
  onChange,
  onBack,
  onNext,
}: StepAccountInfoProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const isExistingAccountMode = !hasExistingSession && accountMode === 'existing'

  const heading = hasExistingSession
    ? 'Lengkapi kontak mitra petani Anda'
    : isExistingAccountMode
      ? 'Masuk dengan akun pembeli Anda'
      : 'Buat akun mitra petani baru'

  const description = hasExistingSession
    ? 'Akun PanganTani Anda sudah aktif dan memakai email serta kata sandi yang sama. Pastikan nomor WhatsApp aktif agar pembeli dapat berkoordinasi saat pengambilan.'
    : isExistingAccountMode
      ? 'Email dan kata sandi akun PanganTani Anda tetap sama untuk Pembeli maupun Petani. Masuk sekali untuk menghubungkan akun Anda dengan profil Mitra Petani.'
      : 'Khusus untuk Anda yang belum pernah mendaftar di PanganTani. Satu akun bisa digunakan untuk menjual hasil panen sekaligus berbelanja.'

  const submitLabel = isSubmitting
    ? isExistingAccountMode
      ? 'Memeriksa akun...'
      : hasExistingSession
        ? 'Menyimpan kontak...'
        : 'Membuat akun...'
    : isExistingAccountMode
      ? 'Masuk & Lanjut Daftar Petani'
      : hasExistingSession
        ? 'Simpan Kontak & Lanjut ke Langkah 2'
        : 'Buat Akun & Lanjut ke Langkah 2'

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onNext()
      }}
      className='flex flex-col gap-6'
    >
      {!hasExistingSession && (
        <Tabs
          value={accountMode}
          onValueChange={(nextValue) => {
            if (nextValue === 'register' || nextValue === 'existing') {
              onAccountModeChange(nextValue)
            }
          }}
        >
          <TabsList className='grid w-full grid-cols-2'>
            <TabsTrigger value='register'>Daftar Akun Baru</TabsTrigger>
            <TabsTrigger value='existing'>Sudah Punya Akun</TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      <div className='flex flex-col gap-2 text-center'>
        <h1 className='type-h1 font-semibold text-foreground'>{heading}</h1>
        <p className='text-base leading-relaxed text-muted-foreground'>{description}</p>
      </div>

      {submitError && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription className='flex flex-col gap-2'>
            <span>{submitError}</span>
            {!hasExistingSession &&
              accountMode === 'register' &&
              submitErrorCode === 'EMAIL_ALREADY_EXISTS' && (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='w-fit'
                  onClick={() => onAccountModeChange('existing')}
                >
                  Masuk dengan Akun Pembeli
                </Button>
              )}
          </AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        {!isExistingAccountMode && (
          <Field data-invalid={Boolean(errors.name) || undefined}>
            <FieldLabel htmlFor='farmer-name'>Nama lengkap sesuai KTP</FieldLabel>
            <Input
              id='farmer-name'
              name='name'
              type='text'
              autoComplete='name'
              enterKeyHint='next'
              placeholder='Contoh: Budi Santoso'
              value={values.name}
              onChange={(event) => onChange({ name: event.target.value })}
              aria-invalid={Boolean(errors.name) || undefined}
            />
            {errors.name && <FieldError errors={[{ message: errors.name }]} />}
          </Field>
        )}

        <Field data-invalid={Boolean(errors.email) || undefined}>
          <FieldLabel htmlFor='farmer-email'>Alamat email aktif</FieldLabel>
          <Input
            id='farmer-email'
            name='email'
            type='email'
            autoComplete='username'
            spellCheck={false}
            autoCorrect='off'
            autoCapitalize='none'
            enterKeyHint='next'
            placeholder='Contoh: pakbudi@email.com'
            value={values.email}
            readOnly={hasExistingSession}
            onChange={(event) => onChange({ email: event.target.value })}
            aria-invalid={Boolean(errors.email) || undefined}
          />
          <FieldDescription>
            {hasExistingSession
              ? 'Menggunakan email akun PanganTani Anda yang sedang aktif.'
              : isExistingAccountMode
                ? 'Masukkan email yang sama dengan akun pembeli PanganTani Anda.'
                : 'Dipakai saat Anda masuk ke akun Mitra Petani maupun Pembeli.'}
          </FieldDescription>
          {errors.email && <FieldError errors={[{ message: errors.email }]} />}
        </Field>

        {!isExistingAccountMode && (
          <Field data-invalid={Boolean(errors.phone) || undefined}>
            <FieldLabel htmlFor='farmer-phone'>Nomor WhatsApp / HP aktif</FieldLabel>
            <Input
              id='farmer-phone'
              name='phone'
              type='tel'
              inputMode='tel'
              autoComplete='tel'
              enterKeyHint={hasExistingSession ? 'done' : 'next'}
              placeholder='Contoh: 081234567890'
              className='tabular-nums'
              value={values.phone}
              onChange={(event) => onChange({ phone: event.target.value.replace(/[^\d+]/g, '') })}
              aria-invalid={Boolean(errors.phone) || undefined}
            />
            <FieldDescription>
              Dipakai untuk koordinasi pengambilan barang dengan pembeli yang sudah memesan.
            </FieldDescription>
            {errors.phone && <FieldError errors={[{ message: errors.phone }]} />}
          </Field>
        )}

        {!hasExistingSession && (
          <Field data-invalid={Boolean(errors.password) || undefined}>
            <div className='flex items-center justify-between gap-2'>
              <FieldLabel htmlFor='farmer-password'>
                {isExistingAccountMode ? 'Kata sandi akun Anda' : 'Buat kata sandi'}
              </FieldLabel>
              {isExistingAccountMode && (
                <Link
                  href='/masuk?next=%2Fdaftar-petani'
                  className='inline-flex min-h-10 items-center rounded-sm px-1 text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                >
                  Lupa kata sandi?
                </Link>
              )}
            </div>
            <InputGroup>
              <InputGroupInput
                id='farmer-password'
                name='password'
                type={showPassword ? 'text' : 'password'}
                autoComplete={isExistingAccountMode ? 'current-password' : 'new-password'}
                enterKeyHint={isExistingAccountMode ? 'done' : 'next'}
                placeholder={
                  isExistingAccountMode
                    ? 'Masukkan kata sandi akun Anda'
                    : 'Minimal 8 karakter (huruf dan angka)'
                }
                value={values.password}
                onChange={(event) => onChange({ password: event.target.value })}
                aria-invalid={Boolean(errors.password) || undefined}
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
            {!isExistingAccountMode && (
              <FieldDescription>
                Contoh yang mudah diingat namun aman: Panen2026 atau KebunBudi1.
              </FieldDescription>
            )}
            {errors.password && <FieldError errors={[{ message: errors.password }]} />}
          </Field>
        )}

        {!hasExistingSession && !isExistingAccountMode && (
          <Field data-invalid={Boolean(errors.confirmPassword) || undefined}>
            <FieldLabel htmlFor='farmer-confirm-password'>Ulangi kata sandi</FieldLabel>
            <InputGroup>
              <InputGroupInput
                id='farmer-confirm-password'
                name='confirmPassword'
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete='new-password'
                enterKeyHint='done'
                placeholder='Ketik ulang kata sandi di atas'
                value={values.confirmPassword}
                onChange={(event) => onChange({ confirmPassword: event.target.value })}
                aria-invalid={Boolean(errors.confirmPassword) || undefined}
              />
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  type='button'
                  size='icon-sm'
                  aria-pressed={showConfirmPassword}
                  aria-label={
                    showConfirmPassword
                      ? 'Sembunyikan ulangi kata sandi'
                      : 'Lihat ulangi kata sandi'
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  {showConfirmPassword ? <EyeOff /> : <Eye />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {errors.confirmPassword && (
              <FieldError errors={[{ message: errors.confirmPassword }]} />
            )}
          </Field>
        )}
      </FieldGroup>

      <div className='flex flex-col gap-2.5'>
        <Button type='submit' size='lg' className='w-full rounded-full' disabled={isSubmitting}>
          {isSubmitting && <Spinner data-icon='inline-start' />}
          <span>{submitLabel}</span>
        </Button>
        {onBack && (
          <Button
            type='button'
            variant='ghost'
            className='w-full rounded-full'
            disabled={isSubmitting}
            onClick={onBack}
          >
            <ArrowLeft data-icon='inline-start' />
            <span>Kembali</span>
          </Button>
        )}
      </div>
    </form>
  )
}
