'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useForm } from '@tanstack/react-form'
import { Camera, CheckCircle2, Trash2 } from 'lucide-react'
import { getFieldErrorMessages } from '@/components/auth/farmer/farmer-form-helpers'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useCurrentUser, useUpdateProfile } from '@/hooks/api/use-auth'
import { isSafeAvatarUrl, validateProfileFormInput } from '@/lib/data/profile-helpers'
import { useProfileAvatarDraft, type ProfileAvatarDraft } from '@/stores/use-profile-avatar-draft'
import { ProfileAvatar } from './profile-avatar'

import { Upload, UploadTrigger } from '@/components/ui/upload'
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_IMAGE_UPLOAD_MB,
  validateImageFile,
} from '@/lib/validation/file-upload'

interface AccountProfileFormProps {
  onVerificationClick?: () => void
}

export function AccountProfileForm({ onVerificationClick }: AccountProfileFormProps = {}) {
  const { data: currentUser } = useCurrentUser()
  const updateProfileMutation = useUpdateProfile()

  const nameInputRef = useRef<HTMLInputElement | null>(null)
  const phoneInputRef = useRef<HTMLInputElement | null>(null)
  const uploadPhotoRef = useRef<HTMLButtonElement>(null)
  const removePhotoRef = useRef<HTMLButtonElement>(null)
  const cancelRemovePhotoRef = useRef<HTMLButtonElement>(null)

  const [avatarDraft, setAvatarDraft] = useState<ProfileAvatarDraft | null>(null)
  const [removePhotoOpen, setRemovePhotoOpen] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState(false)

  const activeAvatarDraft = avatarDraft?.userId === currentUser?.id ? avatarDraft : null

  useLayoutEffect(() => {
    if (!activeAvatarDraft) return

    useProfileAvatarDraft.setState(activeAvatarDraft, true)
    return () => {
      if (useProfileAvatarDraft.getState() === activeAvatarDraft) {
        useProfileAvatarDraft.setState(null, true)
      }
    }
  }, [activeAvatarDraft])

  const form = useForm({
    defaultValues: {
      name: currentUser?.name ?? '',
      organization: currentUser?.organization ?? '',
      phone: currentUser?.phone ?? '',
    },
    onSubmit: async ({ value }) => {
      setSavedNotice(false)
      const errors = validateProfileFormInput(value)
      if (errors.name) {
        nameInputRef.current?.focus()
        return
      }
      if (errors.phone) {
        phoneInputRef.current?.focus()
        return
      }
      if (errors.organization) {
        return
      }

      try {
        await updateProfileMutation.mutateAsync({
          name: value.name.trim(),
          organization: value.organization.trim(),
          phone: value.phone.trim().replace(/[\s-]/g, ''),
          avatarUrl: activeAvatarDraft?.avatarUrl,
        })
      } catch {
        return
      }

      setAvatarDraft((draft) => (draft === activeAvatarDraft ? null : draft))
      setSavedNotice(true)
    },
  })

  if (!currentUser) {
    return null
  }

  const userId = currentUser.id
  const effectiveAvatar = activeAvatarDraft
    ? activeAvatarDraft.avatarUrl
    : isSafeAvatarUrl(currentUser.avatarUrl)

  function handleAvatarFile(file: File | undefined) {
    if (!file) return

    const validationError = validateImageFile(file, {
      maxSizeMessage: `Ukuran foto maksimal ${MAX_IMAGE_UPLOAD_MB} MB.`,
    })
    if (validationError) {
      setAvatarError(validationError)
      return
    }

    setAvatarError(null)
    setSavedNotice(false)

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const safeUrl = isSafeAvatarUrl(reader.result)
        if (safeUrl) {
          setAvatarDraft({ userId, avatarUrl: safeUrl })
        } else {
          setAvatarError('Foto tidak dapat diproses.')
        }
      }
    }
    reader.readAsDataURL(file)
  }

  const orgLabel =
    currentUser.role === 'farmer' ? 'Nama kebun atau kelompok tani' : 'Nama usaha atau organisasi'

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Data Profil</CardTitle>
        </CardHeader>

        <CardContent className='flex flex-col gap-6'>
          {updateProfileMutation.isError && (
            <Alert variant='destructive'>
              <AlertDescription>{updateProfileMutation.error.message}</AlertDescription>
            </Alert>
          )}

          {savedNotice && (
            <Alert>
              <CheckCircle2 aria-hidden='true' />
              <AlertDescription role='status' aria-live='polite'>
                Perubahan data profil disimpan.
              </AlertDescription>
            </Alert>
          )}

          <div className='flex flex-wrap items-center gap-4'>
            <form.Subscribe selector={(state) => state.values.name}>
              {(nameValue) => (
                <ProfileAvatar
                  userId={userId}
                  name={nameValue || currentUser.name}
                  avatarUrl={currentUser.avatarUrl}
                  className='size-20'
                  fallbackClassName='text-lg'
                />
              )}
            </form.Subscribe>

            <div className='flex flex-col gap-2'>
              <div className='flex flex-wrap items-center gap-2'>
                <Upload
                  autoUpload={false}
                  accept={[...ALLOWED_IMAGE_MIME_TYPES]}
                  maxSize={MAX_IMAGE_UPLOAD_BYTES}
                  maxFiles={1}
                  onAdd={(items) => handleAvatarFile(items[0]?.file)}
                  onReject={(item) => handleAvatarFile(item.file)}
                  className='w-auto'
                >
                  <UploadTrigger
                    ref={uploadPhotoRef}
                    variant='outline'
                    size='sm'
                    aria-label='Unggah foto profil'
                    disabled={updateProfileMutation.isPending}
                  >
                    <Camera data-icon='inline-start' aria-hidden='true' />
                    <span>Ubah foto</span>
                  </UploadTrigger>
                </Upload>
                <AlertDialog open={removePhotoOpen} onOpenChange={setRemovePhotoOpen}>
                  {effectiveAvatar && (
                    <AlertDialogTrigger
                      ref={removePhotoRef}
                      render={<Button type='button' variant='ghost' size='sm' />}
                      disabled={updateProfileMutation.isPending}
                    >
                      <Trash2 data-icon='inline-start' aria-hidden='true' />
                      <span>Hapus foto</span>
                    </AlertDialogTrigger>
                  )}
                  <AlertDialogContent
                    initialFocus={cancelRemovePhotoRef}
                    finalFocus={() => removePhotoRef.current ?? uploadPhotoRef.current}
                  >
                    <AlertDialogHeader>
                      <AlertDialogTitle>Hapus foto profil?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Avatar akan menampilkan inisial nama. Pilih Simpan perubahan untuk menyimpan
                        penghapusan foto.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel ref={cancelRemovePhotoRef} type='button'>
                        Batal
                      </AlertDialogCancel>
                      <AlertDialogAction
                        type='button'
                        variant='destructive'
                        onClick={() => {
                          setAvatarDraft({ userId, avatarUrl: null })
                          setAvatarError(null)
                          setSavedNotice(false)
                          setRemovePhotoOpen(false)
                        }}
                      >
                        Hapus foto
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              <p className='text-xs text-muted-foreground'>JPG, PNG, atau WebP maksimal 2 MB.</p>
              {avatarError && (
                <p className='text-xs text-destructive' role='alert'>
                  {avatarError}
                </p>
              )}
            </div>
          </div>

          <FieldGroup>
            <form.Field
              name='name'
              validators={{
                onChange: ({ value }) =>
                  validateProfileFormInput({ name: value, phone: '', organization: '' }).name ??
                  undefined,
              }}
            >
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor='profile-name'>Nama lengkap</FieldLabel>
                    <Input
                      ref={nameInputRef}
                      id='profile-name'
                      name={field.name}
                      type='text'
                      autoComplete='name'
                      required
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        field.handleChange(event.target.value)
                        setSavedNotice(false)
                      }}
                      aria-invalid={isInvalid}
                      aria-describedby={isInvalid ? 'profile-name-error' : undefined}
                    />
                    {isInvalid && <FieldError id='profile-name-error' errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field
              name='organization'
              validators={{
                onChange: ({ value }) =>
                  validateProfileFormInput({ name: 'Valid Name', phone: '', organization: value })
                    .organization ?? undefined,
              }}
            >
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor='profile-organization'>{orgLabel}</FieldLabel>
                    <Input
                      id='profile-organization'
                      name={field.name}
                      type='text'
                      autoComplete='organization'
                      placeholder='Contoh: Dapur Umum Yayasan Kasih'
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        field.handleChange(event.target.value)
                        setSavedNotice(false)
                      }}
                      aria-invalid={isInvalid}
                      aria-describedby={isInvalid ? 'profile-org-error' : undefined}
                    />
                    {isInvalid && <FieldError id='profile-org-error' errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field
              name='phone'
              validators={{
                onChange: ({ value }) =>
                  validateProfileFormInput({ name: 'Valid Name', phone: value, organization: '' })
                    .phone ?? undefined,
              }}
            >
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor='profile-phone'>Nomor WhatsApp</FieldLabel>
                    <FieldDescription id='profile-phone-hint'>
                      Format 08xxxxxxxxxx, dipakai untuk koordinasi pengambilan panen.
                    </FieldDescription>
                    <Input
                      ref={phoneInputRef}
                      id='profile-phone'
                      name={field.name}
                      type='tel'
                      inputMode='tel'
                      autoComplete='tel'
                      placeholder='081234567890'
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        field.handleChange(event.target.value)
                        setSavedNotice(false)
                      }}
                      aria-invalid={isInvalid}
                      aria-describedby={
                        isInvalid ? 'profile-phone-hint profile-phone-error' : 'profile-phone-hint'
                      }
                    />
                    {isInvalid && <FieldError id='profile-phone-error' errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <Field data-disabled>
              <FieldLabel htmlFor='profile-email'>Alamat email</FieldLabel>
              <Input
                id='profile-email'
                name='email'
                type='email'
                value={currentUser.email}
                disabled
                aria-describedby='profile-email-note'
              />
              <FieldDescription id='profile-email-note'>
                Status verifikasi kontak dapat dicek di{' '}
                {onVerificationClick ? (
                  <Button
                    type='button'
                    variant='link'
                    onClick={onVerificationClick}
                    className='h-auto min-h-0 p-0 text-inherit underline underline-offset-4'
                  >
                    Kontak &amp; Verifikasi
                  </Button>
                ) : (
                  <Link href='/akun/verifikasi' className='underline underline-offset-4'>
                    Kontak &amp; Verifikasi
                  </Link>
                )}
                .
              </FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>

        <CardFooter className='justify-end'>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button type='submit' disabled={isSubmitting || updateProfileMutation.isPending}>
                {(isSubmitting || updateProfileMutation.isPending) && (
                  <Spinner data-icon='inline-start' />
                )}
                <span>
                  {isSubmitting || updateProfileMutation.isPending
                    ? 'Menyimpan...'
                    : 'Simpan perubahan'}
                </span>
              </Button>
            )}
          </form.Subscribe>
        </CardFooter>
      </Card>
    </form>
  )
}
