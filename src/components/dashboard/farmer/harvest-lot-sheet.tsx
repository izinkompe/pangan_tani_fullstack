'use client'

import { useForm } from '@tanstack/react-form'
import { AlertCircle } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { DatePickerField } from '@/components/ui/date-picker'
import { Button } from '@/components/ui/button'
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
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useCreateHarvestLot, useUpdateHarvestLot } from '@/hooks/api/use-harvest-lots'
import { mainCategories } from '@/lib/data/categories'
import { parseWeightInputKg } from '@/lib/data/offer-detail-helpers'
import { getFieldErrorMessages } from '@/lib/form-errors'
import type { FarmerFarm } from '@/types/api/farmer-management'
import { type HarvestLot, SaveHarvestLotRequestSchema } from '@/types/api/harvest-lots'
import type { CommodityCondition } from '@/types/api/offers'
import { OFFER_CONDITION_OPTIONS, toOfferDateInputValue } from './offer-form-sections'

interface HarvestLotSheetProps {
  open: boolean
  lot: HarvestLot | null
  activeFarms: FarmerFarm[]
  onOpenChange: (open: boolean) => void
}

function HarvestLotForm({
  lot,
  activeFarms,
  onSuccess,
  onCancel,
}: {
  lot: HarvestLot | null
  activeFarms: FarmerFarm[]
  onSuccess: () => void
  onCancel: () => void
}) {
  const isEdit = Boolean(lot)
  const createLot = useCreateHarvestLot()
  const updateLot = useUpdateHarvestLot()
  const activeMutation = isEdit ? updateLot : createLot

  const form = useForm({
    defaultValues: {
      farmId: lot?.farmId ?? activeFarms[0]?.id ?? '',
      commodityName: lot?.commodityName ?? '',
      category: lot?.category ?? mainCategories[0]?.label ?? 'Sayuran',
      condition: (lot?.condition ?? 'surplus') as CommodityCondition,
      harvestDate: toOfferDateInputValue(lot?.harvestDate),
      totalHarvestedKg: lot ? String(lot.totalHarvestedKg) : '',
      notes: lot?.notes ?? '',
    },
    onSubmit: async ({ value }) => {
      const parsedTotal = parseWeightInputKg(value.totalHarvestedKg)
      const parsed = SaveHarvestLotRequestSchema.safeParse({
        farmId: value.farmId || undefined,
        commodityName: value.commodityName.trim(),
        category: value.category,
        condition: value.condition,
        harvestDate: new Date(`${value.harvestDate}T08:00:00`).toISOString(),
        totalHarvestedKg: parsedTotal !== null && Number.isFinite(parsedTotal) ? parsedTotal : 0,
        notes: value.notes.trim() || undefined,
      })
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message ?? 'Periksa kembali data panen')
        return
      }

      if (lot && parsed.data.totalHarvestedKg + 0.0001 < lot.allocatedKg) {
        toast.error(`Total panen minimal ${lot.allocatedKg.toFixed(1)} kg sesuai alokasi saat ini`)
        return
      }

      try {
        if (lot) {
          await updateLot.mutateAsync({ lotId: lot.id, payload: parsed.data })
          toast.success('Catatan panen berhasil diperbarui')
        } else {
          await createLot.mutateAsync(parsed.data)
          toast.success('Catatan panen baru berhasil disimpan')
        }
        onSuccess()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Gagal menyimpan catatan panen')
      }
    },
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        form.handleSubmit()
      }}
      className='flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4'
    >
      {activeMutation.error && (
        <Alert variant='destructive'>
          <AlertCircle />
          <AlertDescription>{activeMutation.error.message}</AlertDescription>
        </Alert>
      )}

      <FieldGroup>
        <form.Field name='farmId'>
          {(field) => {
            const farmItems = [
              { value: '__none__', label: 'Tidak ditautkan ke kebun' },
              ...activeFarms.map((farm) => ({ value: farm.id, label: farm.name })),
            ]
            return (
              <Field>
                <FieldLabel>Kebun Asal (Opsional)</FieldLabel>
                <Select
                  items={farmItems}
                  value={field.state.value || '__none__'}
                  onValueChange={(value) =>
                    field.handleChange(value === '__none__' || !value ? '' : value)
                  }
                >
                  <SelectTrigger className='h-11 w-full'>
                    <SelectValue placeholder='Pilih kebun asal' />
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

        <form.Field
          name='commodityName'
          validators={{
            onBlur: ({ value }) =>
              value.trim().length < 3 ? 'Nama komoditas minimal 3 karakter' : undefined,
          }}
        >
          {(field) => {
            const errors = getFieldErrorMessages(field.state.meta.errors)
            return (
              <Field data-invalid={errors.length > 0 || undefined}>
                <FieldLabel htmlFor={field.name}>Nama Komoditas</FieldLabel>
                <Input
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder='Contoh: Tomat Merah Kebun Atas'
                  className='h-11'
                />
                {errors.length > 0 && <FieldError errors={errors} />}
              </Field>
            )
          }}
        </form.Field>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <form.Field name='category'>
            {(field) => {
              const categoryItems = mainCategories.map((cat) => ({
                value: cat.label,
                label: cat.label,
              }))
              return (
                <Field>
                  <FieldLabel>Kategori</FieldLabel>
                  <Select
                    items={categoryItems}
                    value={field.state.value}
                    onValueChange={(value) => {
                      if (value) field.handleChange(value)
                    }}
                  >
                    <SelectTrigger className='h-11 w-full'>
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

          <form.Field name='condition'>
            {(field) => (
              <Field>
                <FieldLabel>Kondisi</FieldLabel>
                <Select
                  items={OFFER_CONDITION_OPTIONS}
                  value={field.state.value}
                  onValueChange={(value) => {
                    if (value) field.handleChange(value as CommodityCondition)
                  }}
                >
                  <SelectTrigger className='h-11 w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {OFFER_CONDITION_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
        </div>

        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <form.Field name='harvestDate'>
            {(field) => (
              <Field>
                <FieldLabel htmlFor={field.name}>Tanggal Panen</FieldLabel>
                <DatePickerField
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  triggerClassName='h-11'
                />
              </Field>
            )}
          </form.Field>

          <form.Field
            name='totalHarvestedKg'
            validators={{
              onBlur: ({ value }) => {
                const parsed = parseWeightInputKg(value)
                if (parsed === null || !Number.isFinite(parsed) || parsed <= 0) {
                  return 'Total panen harus lebih dari 0 kg'
                }
                if (lot && parsed + 0.0001 < lot.allocatedKg) {
                  return `Minimal ${lot.allocatedKg.toFixed(1)} kg`
                }
                return undefined
              },
            }}
          >
            {(field) => {
              const errors = getFieldErrorMessages(field.state.meta.errors)
              return (
                <Field data-invalid={errors.length > 0 || undefined}>
                  <FieldLabel htmlFor={field.name}>Total Panen (kg)</FieldLabel>
                  <Input
                    id={field.name}
                    type='number'
                    min={lot ? lot.allocatedKg : 0.001}
                    step='0.001'
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder='Contoh: 120'
                    className='h-11'
                  />
                  {lot && (
                    <FieldDescription>
                      Sudah dialokasikan: {lot.allocatedKg.toFixed(1)} kg
                    </FieldDescription>
                  )}
                  {errors.length > 0 && <FieldError errors={errors} />}
                </Field>
              )
            }}
          </form.Field>
        </div>

        <form.Field name='notes'>
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>Catatan Panen (Opsional)</FieldLabel>
              <Textarea
                id={field.name}
                rows={3}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder='Catatan kualitas, penyimpanan, atau pembagian grade...'
              />
            </Field>
          )}
        </form.Field>
      </FieldGroup>

      <SheetFooter className='mt-auto px-0'>
        <Button type='button' variant='outline' onClick={onCancel} className='min-h-11'>
          Batal
        </Button>
        <Button type='submit' disabled={activeMutation.isPending} className='min-h-11'>
          {activeMutation.isPending && <Spinner data-icon='inline-start' />}
          {isEdit ? 'Simpan Perubahan' : 'Simpan Catatan'}
        </Button>
      </SheetFooter>
    </form>
  )
}

export function HarvestLotSheet({ open, lot, activeFarms, onOpenChange }: HarvestLotSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col sm:max-w-lg'>
        <SheetHeader>
          <SheetTitle>{lot ? 'Edit Catatan Panen' : 'Catat Panen Baru'}</SheetTitle>
        </SheetHeader>
        {open && (
          <HarvestLotForm
            key={lot?.id ?? 'new'}
            lot={lot}
            activeFarms={activeFarms}
            onSuccess={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
