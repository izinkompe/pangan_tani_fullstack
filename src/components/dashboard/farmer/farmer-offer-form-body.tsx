'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from '@tanstack/react-form'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useCreateFarmerOffer, useUpdateFarmerOffer } from '@/hooks/api/use-farmer-management'
import { mainCategories } from '@/lib/data/categories'
import { getFieldErrorMessages } from '@/lib/form-errors'
import { createUniqueId } from '@/lib/utils'
import type { FarmerFarm } from '@/types/api/farmer-management'
import { SaveFarmerOfferRequestSchema } from '@/types/api/farmer-management'
import type { HarvestLot } from '@/types/api/harvest-lots'
import type { CommodityCondition, Offer, ScheduleSlot } from '@/types/api/offers'
import {
  DynamicPriceSection,
  HarvestLotSelector,
  OFFER_CONDITION_OPTIONS,
  OfferDeadlineField,
  OfferFormActions,
  OfferHarvestDateField,
  OfferPortionNoteField,
  ScheduleSlotsEditor,
  buildOfferFormDefaults,
  toOfferDateInputValue,
} from './offer-form-sections'
import { OfferPhotosField } from './offer-photos-field'

export function OfferFormBody({
  activeFarms,
  harvestLots = [],
  initialLotId,
  existingOffer,
  copySource,
  isVerified,
}: {
  activeFarms: FarmerFarm[]
  harvestLots?: HarvestLot[]
  initialLotId?: string
  existingOffer?: Offer
  copySource?: Offer
  isVerified: boolean
}) {
  const router = useRouter()
  const isEdit = Boolean(existingOffer)
  const source = existingOffer ?? copySource
  const createOffer = useCreateFarmerOffer()
  const updateOffer = useUpdateFarmerOffer(existingOffer?.id ?? '')
  const activeMutation = isEdit ? updateOffer : createOffer
  const submitStatusRef = useRef<'draft' | 'active'>('draft')
  const [slotError, setSlotError] = useState<string | null>(null)
  const initialLot =
    !existingOffer && !copySource && initialLotId
      ? harvestLots.find((lot) => lot.id === initialLotId)
      : undefined

  const defaultFarmId =
    source?.farmId && activeFarms.some((farm) => farm.id === source.farmId)
      ? source.farmId
      : initialLot?.farmId && activeFarms.some((farm) => farm.id === initialLot.farmId)
        ? initialLot.farmId
        : (activeFarms[0]?.id ?? '')

  const defaultSlots: ScheduleSlot[] = existingOffer?.pickupScheduleSlots?.length
    ? existingOffer.pickupScheduleSlots
    : [
        {
          id: createUniqueId('slot-').slice(0, 13),
          date: toOfferDateInputValue(undefined, 1),
          startTime: '08:00',
          endTime: '11:00',
          isAvailable: true,
        },
      ]

  const form = useForm({
    defaultValues: buildOfferFormDefaults({
      existingOffer,
      copySource,
      initialLot,
      defaultFarmId,
      defaultSlots,
    }),
    onSubmit: async ({ value }) => {
      activeMutation.reset()
      setSlotError(null)
      const parsedStock = Math.round(Number(value.availableStockKg.replace(',', '.')) * 1000) / 1000
      const parsedPrice = Math.round(Number(value.pricePerKg))
      const validSlots = value.pickupScheduleSlots.filter(
        (slot) => slot.date && slot.startTime && slot.endTime && slot.endTime > slot.startTime
      )
      if (validSlots.length === 0) {
        setSlotError('Tambahkan minimal satu slot jadwal dengan jam selesai setelah jam mulai.')
        return
      }

      const dynamicPriceRule = value.dynamicEnabled
        ? {
            startPrice: Number(value.startPrice),
            minPrice: Number(value.minPrice),
            dropIntervalHours: Number(value.dropIntervalHours),
            dropAmount: Number(value.dropAmount),
          }
        : undefined

      const parsedHarvest = value.harvestDate ? new Date(`${value.harvestDate}T06:00:00`) : null
      const harvestIso =
        parsedHarvest && Number.isFinite(parsedHarvest.getTime()) ? parsedHarvest.toISOString() : ''
      const parsedDeadline = value.orderDeadline ? new Date(value.orderDeadline) : null
      const deadlineMs = parsedDeadline ? parsedDeadline.getTime() : Number.NaN
      const deadlineIso = Number.isFinite(deadlineMs) ? new Date(deadlineMs).toISOString() : ''

      if (
        submitStatusRef.current === 'active' &&
        (!Number.isFinite(deadlineMs) || deadlineMs <= Date.now())
      ) {
        setSlotError('Batas waktu pemesanan harus lebih dari waktu saat ini.')
        return
      }

      const validated = SaveFarmerOfferRequestSchema.safeParse({
        farmId: value.farmId,
        harvestLotId: value.harvestLotId || undefined,
        commodityName: value.commodityName.trim(),
        category: value.category,
        condition: value.condition,
        conditionNote: value.conditionNote.trim() || undefined,
        surplusReason: value.surplusReason.trim() || undefined,
        estimatedPortionNote: value.estimatedPortionNote.trim() || undefined,
        harvestDate: harvestIso,
        availableStockKg: Number.isFinite(parsedStock) ? parsedStock : 0,
        pricePerKg: Number.isFinite(parsedPrice) ? parsedPrice : 0,
        dynamicPriceRule,
        orderDeadline: deadlineIso,
        pickupScheduleSlots: validSlots,
        photos: value.photos,
        status: submitStatusRef.current,
      })

      if (!validated.success) {
        setSlotError(
          validated.error.issues[0]?.message ?? 'Periksa kembali seluruh isian penawaran.'
        )
        return
      }

      try {
        if (isEdit) {
          await updateOffer.mutateAsync(validated.data)
          toast.success('Penawaran berhasil diperbarui')
        } else {
          await createOffer.mutateAsync(validated.data)
          toast.success('Penawaran baru berhasil disimpan')
        }
        router.push('/dashboard/penawaran')
      } catch {
        return
      }
    },
  })

  return (
    <Card className='max-w-4xl'>
      <CardHeader>
        <CardTitle>
          {isEdit
            ? 'Sunting penawaran panen'
            : copySource
              ? 'Salin ke draf penawaran baru'
              : 'Buat penawaran panen'}
        </CardTitle>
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
          {copySource && (
            <Alert>
              <AlertCircle />
              <AlertDescription>
                Isi ulang tanggal panen, kondisi, stok tersedia, dan batas waktu pemesanan sebelum
                menerbitkan.
              </AlertDescription>
            </Alert>
          )}

          {isEdit && (existingOffer?.reservedStockKg ?? 0) > 0 && (
            <Alert>
              <AlertCircle />
              <AlertDescription>
                Perubahan harga atau jadwal hanya berlaku untuk pesanan baru.
              </AlertDescription>
            </Alert>
          )}

          {(activeMutation.isError || slotError) && (
            <Alert variant='destructive'>
              <AlertCircle />
              <AlertDescription>{activeMutation.error?.message ?? slotError}</AlertDescription>
            </Alert>
          )}

          <FieldGroup>
            <form.Field name='harvestLotId'>
              {(field) => (
                <HarvestLotSelector
                  lots={harvestLots}
                  selectedLotId={field.state.value}
                  onSelectLot={(lotId) => {
                    field.handleChange(lotId)
                    const lot = harvestLots.find((item) => item.id === lotId)
                    if (!lot) return
                    if (lot.farmId && activeFarms.some((farm) => farm.id === lot.farmId)) {
                      form.setFieldValue('farmId', lot.farmId)
                    }
                    form.setFieldValue('commodityName', lot.commodityName)
                    form.setFieldValue('category', lot.category)
                    form.setFieldValue('condition', lot.condition)
                    form.setFieldValue('harvestDate', toOfferDateInputValue(lot.harvestDate))
                    if (!isEdit) {
                      form.setFieldValue('availableStockKg', String(lot.remainingKg))
                    }
                  }}
                />
              )}
            </form.Field>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <form.Field name='farmId'>
                {(field) => {
                  const farmItems = activeFarms.map((farm) => ({
                    value: farm.id,
                    label: `${farm.name} (${farm.areaName})`,
                  }))
                  return (
                    <Field>
                      <FieldLabel htmlFor='offer-farm-id'>Kebun asal panen</FieldLabel>
                      <Select
                        items={farmItems}
                        value={field.state.value}
                        onValueChange={(val) => {
                          if (val) field.handleChange(val)
                        }}
                      >
                        <SelectTrigger id='offer-farm-id'>
                          <SelectValue placeholder='Pilih kebun aktif' />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {farmItems.map((farm) => (
                              <SelectItem key={farm.value} value={farm.value}>
                                {farm.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  )
                }}
              </form.Field>

              <form.Field name='category'>
                {(field) => {
                  const categoryItems = mainCategories.map((cat) => ({
                    value: cat.label,
                    label: cat.label,
                  }))
                  return (
                    <Field>
                      <FieldLabel htmlFor='offer-category'>Kategori komoditas</FieldLabel>
                      <Select
                        items={categoryItems}
                        value={field.state.value}
                        onValueChange={(val) => {
                          if (val) field.handleChange(val)
                        }}
                      >
                        <SelectTrigger id='offer-category'>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {categoryItems.map((cat) => (
                              <SelectItem key={cat.value} value={cat.value}>
                                {cat.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                  )
                }}
              </form.Field>
            </div>

            <form.Field name='commodityName'>
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor='offer-commodity-name'>Nama komoditas</FieldLabel>
                    <Input
                      id='offer-commodity-name'
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder='Contoh: Tomat Ceri Grade B Segar'
                      maxLength={120}
                      aria-invalid={isInvalid || undefined}
                    />
                    {isInvalid && <FieldError errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              <form.Field name='condition'>
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor='offer-condition'>Kondisi pangan</FieldLabel>
                    <Select
                      items={OFFER_CONDITION_OPTIONS}
                      value={field.state.value}
                      onValueChange={(val) => {
                        if (val) field.handleChange(val as CommodityCondition)
                      }}
                    >
                      <SelectTrigger id='offer-condition'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {OFFER_CONDITION_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>

              <form.Field name='harvestDate'>
                {(field) => (
                  <OfferHarvestDateField
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                  />
                )}
              </form.Field>
            </div>

            <form.Field name='surplusReason'>
              {(field) => (
                <Field>
                  <FieldLabel htmlFor='offer-surplus-reason'>Alasan surplus panen</FieldLabel>
                  <Textarea
                    id='offer-surplus-reason'
                    name={field.name}
                    rows={2}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder='Contoh: Kelebihan panen harian mitra atau ukuran tidak seragam'
                    maxLength={280}
                  />
                </Field>
              )}
            </form.Field>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
              <form.Field name='availableStockKg'>
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor='offer-stock-kg'>Stok tersedia (kg)</FieldLabel>
                    <Input
                      id='offer-stock-kg'
                      name={field.name}
                      type='number'
                      step='0.001'
                      min='0.001'
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder='Contoh: 50'
                    />
                    <FieldDescription>Ketelitian hingga 0,001 kg.</FieldDescription>
                  </Field>
                )}
              </form.Field>

              <form.Field name='pricePerKg'>
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor='offer-price-kg'>Harga per kg (IDR)</FieldLabel>
                    <Input
                      id='offer-price-kg'
                      name={field.name}
                      type='number'
                      min='100'
                      step='100'
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder='Contoh: 12000'
                    />
                  </Field>
                )}
              </form.Field>

              <form.Field name='orderDeadline'>
                {(field) => (
                  <OfferDeadlineField
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                  />
                )}
              </form.Field>
            </div>

            <form.Field name='estimatedPortionNote'>
              {(field) => (
                <OfferPortionNoteField
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                />
              )}
            </form.Field>

            <form.Subscribe selector={(state) => state.values}>
              {(values) => (
                <DynamicPriceSection
                  enabled={values.dynamicEnabled}
                  startPrice={values.startPrice}
                  minPrice={values.minPrice}
                  dropIntervalHours={values.dropIntervalHours}
                  dropAmount={values.dropAmount}
                  onToggle={(checked) => form.setFieldValue('dynamicEnabled', checked)}
                  onStartPriceChange={(next) => form.setFieldValue('startPrice', next)}
                  onMinPriceChange={(next) => form.setFieldValue('minPrice', next)}
                  onIntervalChange={(next) => form.setFieldValue('dropIntervalHours', next)}
                  onAmountChange={(next) => form.setFieldValue('dropAmount', next)}
                />
              )}
            </form.Subscribe>

            <form.Field name='photos'>
              {(field) => (
                <OfferPhotosField photos={field.state.value} onChange={field.handleChange} />
              )}
            </form.Field>

            <form.Field name='pickupScheduleSlots'>
              {(field) => (
                <ScheduleSlotsEditor
                  slots={field.state.value}
                  onChange={field.handleChange}
                  defaultDate={toOfferDateInputValue(undefined, 1)}
                />
              )}
            </form.Field>
          </FieldGroup>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <OfferFormActions
                isSubmitting={isSubmitting}
                isPending={activeMutation.isPending}
                isVerified={isVerified}
                onSelectStatus={(status) => {
                  submitStatusRef.current = status
                }}
              />
            )}
          </form.Subscribe>
        </form>
      </CardContent>
    </Card>
  )
}
