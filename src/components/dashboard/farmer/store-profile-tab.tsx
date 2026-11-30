'use client'

import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { AlertCircle, Landmark, Lock } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useCurrentUser } from '@/hooks/api/use-auth'
import {
  useFarmerBankAccount,
  useFarmerFarms,
  useUpdateFarmerStoreSettings,
} from '@/hooks/api/use-farmer-management'
import { maskBankAccountNumber } from '@/lib/auth/mask-bank-account'
import { formatShortDateId } from '@/lib/data/profile-helpers'
import { getFieldErrorMessages } from '@/lib/form-errors'
import type { CommodityCategory } from '@/types/api/auth'
import {
  UpdateFarmerStoreSettingsRequestSchema,
  type FarmerStoreSettings,
  type UpdateFarmerStoreSettingsRequest,
} from '@/types/api/farmer-management'
import { BankAccountSheet } from './bank-account-sheet'
import { StoreMediaFields } from './store-media-fields'
import { StorePreview } from './store-preview'

const COMMODITY_OPTIONS: ReadonlyArray<{ value: CommodityCategory; label: string }> = [
  { value: 'sayuran', label: 'Sayuran' },
  { value: 'buah', label: 'Buah' },
  { value: 'padi-biji', label: 'Padi & Biji' },
  { value: 'rempah-umbi', label: 'Rempah & Umbi' },
  { value: 'lainnya', label: 'Lainnya' },
]

export function StoreProfileTab({ settings }: { settings: FarmerStoreSettings }) {
  const { data: user } = useCurrentUser()
  const { data: farms = [] } = useFarmerFarms()
  const updateMutation = useUpdateFarmerStoreSettings()
  const { data: bankAccount } = useFarmerBankAccount()
  const [bankSheetOpen, setBankSheetOpen] = useState(false)

  const activeAreaName =
    farms.find((farm) => farm.status === 'active')?.areaName ?? farms[0]?.areaName

  const form = useForm({
    defaultValues: {
      storeName: settings.storeName,
      description: settings.description,
      publicPickupNotes: settings.publicPickupNotes,
      primaryCommodities: settings.primaryCommodities,
      logoImage: settings.logoImage ?? null,
      coverImage: settings.coverImage ?? null,
    } as UpdateFarmerStoreSettingsRequest,
    validators: {
      onSubmit: UpdateFarmerStoreSettingsRequestSchema,
    },
    onSubmit: async ({ value }) => {
      await updateMutation.mutateAsync({
        storeName: value.storeName,
        description: value.description,
        publicPickupNotes: value.publicPickupNotes,
        primaryCommodities: value.primaryCommodities,
        logoImage: value.logoImage,
        coverImage: value.coverImage,
      })
      toast.success('Pengaturan toko berhasil disimpan.')
    },
  })

  return (
    <div className='grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start'>
      <div className='flex flex-col gap-4'>
        {updateMutation.isError && (
          <Alert variant='destructive'>
            <AlertCircle />
            <AlertDescription>{updateMutation.error.message}</AlertDescription>
          </Alert>
        )}

        <Card className='min-w-0'>
          <CardHeader>
            <CardTitle>Profil toko publik</CardTitle>
            <CardDescription>Diperbarui {formatShortDateId(settings.updatedAt)}</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              noValidate
              className='flex flex-col gap-6'
              onSubmit={(event) => {
                event.preventDefault()
                event.stopPropagation()
                void form.handleSubmit()
              }}
            >
              <FieldGroup>
                <form.Subscribe
                  selector={(state) => ({
                    logoImage: state.values.logoImage,
                    coverImage: state.values.coverImage,
                  })}
                >
                  {(media) => (
                    <StoreMediaFields
                      logoImage={media.logoImage}
                      coverImage={media.coverImage}
                      onLogoChange={(url) => form.setFieldValue('logoImage', url)}
                      onCoverChange={(url) => form.setFieldValue('coverImage', url)}
                    />
                  )}
                </form.Subscribe>

                <form.Field name='storeName'>
                  {(field) => {
                    const errors = getFieldErrorMessages(field.state.meta.errors)
                    const isInvalid = field.state.meta.isTouched && errors.length > 0
                    return (
                      <Field data-invalid={isInvalid || undefined}>
                        <FieldLabel htmlFor='store-name'>Nama toko atau kelompok tani</FieldLabel>
                        <Input
                          id='store-name'
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          maxLength={100}
                          aria-invalid={isInvalid || undefined}
                        />
                        {isInvalid && <FieldError errors={errors} />}
                      </Field>
                    )
                  }}
                </form.Field>

                <form.Field name='description'>
                  {(field) => {
                    const errors = getFieldErrorMessages(field.state.meta.errors)
                    const isInvalid = field.state.meta.isTouched && errors.length > 0
                    return (
                      <Field data-invalid={isInvalid || undefined}>
                        <FieldLabel htmlFor='store-description'>Deskripsi singkat toko</FieldLabel>
                        <Textarea
                          id='store-description'
                          name={field.name}
                          rows={3}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          maxLength={500}
                          aria-invalid={isInvalid || undefined}
                        />
                        {isInvalid && <FieldError errors={errors} />}
                      </Field>
                    )
                  }}
                </form.Field>

                <form.Field name='publicPickupNotes'>
                  {(field) => {
                    const errors = getFieldErrorMessages(field.state.meta.errors)
                    const isInvalid = field.state.meta.isTouched && errors.length > 0
                    return (
                      <Field data-invalid={isInvalid || undefined}>
                        <FieldLabel htmlFor='store-pickup-notes'>
                          Catatan pengambilan umum
                        </FieldLabel>
                        <Textarea
                          id='store-pickup-notes'
                          name={field.name}
                          rows={2}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          maxLength={240}
                          aria-invalid={isInvalid || undefined}
                        />
                        <FieldDescription>
                          Tampil di profil toko sebelum pembeli memesan.
                        </FieldDescription>
                        {isInvalid && <FieldError errors={errors} />}
                      </Field>
                    )
                  }}
                </form.Field>

                <form.Field name='primaryCommodities'>
                  {(field) => (
                    <Field>
                      <FieldLabel>Kategori komoditas utama</FieldLabel>
                      <ToggleGroup
                        multiple
                        variant='outline'
                        value={field.state.value}
                        onValueChange={(values) =>
                          field.handleChange(values as CommodityCategory[])
                        }
                        className='flex-wrap justify-start'
                      >
                        {COMMODITY_OPTIONS.map((option) => (
                          <ToggleGroupItem key={option.value} value={option.value}>
                            {option.label}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </Field>
                  )}
                </form.Field>
              </FieldGroup>

              <div className='flex justify-end'>
                <form.Subscribe selector={(state) => state.isSubmitting}>
                  {(isSubmitting) => (
                    <Button
                      type='submit'
                      className='w-full sm:w-auto'
                      disabled={isSubmitting || updateMutation.isPending}
                    >
                      {(isSubmitting || updateMutation.isPending) && (
                        <Spinner data-icon='inline-start' />
                      )}
                      <span>Simpan perubahan</span>
                    </Button>
                  )}
                </form.Subscribe>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className='flex flex-col gap-6'>
        <form.Subscribe selector={(state) => state.values}>
          {(values) => (
            <StorePreview
              storeName={values.storeName}
              description={values.description}
              publicPickupNotes={values.publicPickupNotes}
              primaryCommodities={values.primaryCommodities}
              logoImage={values.logoImage}
              coverImage={values.coverImage}
              publicAreaName={activeAreaName}
              isVerifiedFarmer={user?.isVerifiedFarmer}
            />
          )}
        </form.Subscribe>

        <Card className='min-w-0'>
          <CardHeader>
            <div className='flex items-start justify-between gap-2'>
              <CardTitle>Rekening penerimaan dana</CardTitle>
              <Badge variant='outline'>
                <Lock className='icon-xs' aria-hidden='true' />
                <span>Privat</span>
              </Badge>
            </div>
            <CardDescription>
              Digunakan untuk penyaluran dana hasil transaksi selesai.
            </CardDescription>
          </CardHeader>
          <CardContent className='flex flex-col gap-3 text-sm'>
            <div className='flex items-center gap-2 text-foreground'>
              <Landmark className='icon-sm text-muted-foreground' aria-hidden='true' />
              <span className='font-medium'>{bankAccount?.bankName || 'Belum diisi'}</span>
            </div>
            <div>
              <p className='text-meta text-muted-foreground'>Nomor rekening</p>
              <p className='font-mono font-medium text-foreground'>
                {bankAccount?.accountNumber
                  ? maskBankAccountNumber(bankAccount.accountNumber)
                  : 'Belum ada nomor rekening'}
              </p>
            </div>
            <div>
              <p className='text-meta text-muted-foreground'>Pemilik rekening</p>
              <p className='text-foreground'>{bankAccount?.accountHolderName || '-'}</p>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              variant='outline'
              className='w-full sm:w-auto'
              onClick={() => setBankSheetOpen(true)}
            >
              Ubah rekening
            </Button>
          </CardFooter>
        </Card>
      </div>

      <BankAccountSheet
        open={bankSheetOpen}
        onOpenChange={setBankSheetOpen}
        initialAccount={
          bankAccount ?? {
            bankName: 'BRI',
            accountNumber: '',
            accountHolderName: '',
          }
        }
        onSaved={() => toast.success('Rekening penerimaan dana berhasil diperbarui.')}
      />
    </div>
  )
}
