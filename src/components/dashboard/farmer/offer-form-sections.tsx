'use client'

import { Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { DatePickerField } from '@/components/ui/date-picker'
import { Spinner } from '@/components/ui/spinner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { formatWeightKg } from '@/lib/format'
import { createUniqueId } from '@/lib/utils'
import type { HarvestLot } from '@/types/api/harvest-lots'
import type { CommodityCondition, Offer, ScheduleSlot } from '@/types/api/offers'
import { mainCategories } from '@/lib/data/categories'
import { DynamicPricePreview } from './dynamic-price-preview'

interface OfferFieldProps {
  name: string
  value: string
  onBlur: () => void
  onValueChange: (value: string) => void
}

export function OfferHarvestDateField(props: OfferFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor='offer-harvest-date'>Tanggal panen</FieldLabel>
      <DatePickerField id='offer-harvest-date' {...props} />
    </Field>
  )
}

export function OfferDeadlineField({ onValueChange, ...props }: OfferFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor='offer-deadline'>Batas waktu pemesanan</FieldLabel>
      <Input
        id='offer-deadline'
        type='datetime-local'
        onChange={(event) => onValueChange(event.target.value)}
        {...props}
      />
    </Field>
  )
}

export function OfferPortionNoteField({ onValueChange, ...props }: OfferFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor='offer-portion-note'>Catatan estimasi isi per kg (opsional)</FieldLabel>
      <Input
        id='offer-portion-note'
        onChange={(event) => onValueChange(event.target.value)}
        placeholder='Contoh: Estimasi ±6–8 buah ukuran campur per kg'
        maxLength={160}
        {...props}
      />
      <FieldDescription>Tidak mengubah satuan transaksi kg.</FieldDescription>
    </Field>
  )
}

export function buildOfferFormDefaults({
  existingOffer,
  copySource,
  initialLot,
  defaultFarmId,
  defaultSlots,
}: {
  existingOffer?: Offer
  copySource?: Offer
  initialLot?: HarvestLot
  defaultFarmId: string
  defaultSlots: ScheduleSlot[]
}) {
  const source = existingOffer ?? copySource
  return {
    farmId: defaultFarmId,
    harvestLotId: existingOffer?.harvestLotId ?? initialLot?.id ?? '',
    commodityName: copySource
      ? `${copySource.commodityName} (Salinan)`
      : (existingOffer?.commodityName ?? initialLot?.commodityName ?? ''),
    category: source?.category ?? initialLot?.category ?? mainCategories[0].label,
    condition: (existingOffer?.condition ??
      initialLot?.condition ??
      'surplus') as CommodityCondition,
    conditionNote: existingOffer?.conditionNote ?? '',
    surplusReason: source?.surplusReason ?? '',
    estimatedPortionNote: source?.estimatedPortionNote ?? '',
    harvestDate: existingOffer
      ? toOfferDateInputValue(existingOffer.harvestDate)
      : initialLot
        ? toOfferDateInputValue(initialLot.harvestDate)
        : '',
    availableStockKg: existingOffer
      ? String(existingOffer.availableStockKg)
      : initialLot
        ? String(initialLot.remainingKg)
        : '',
    pricePerKg: source ? String(source.pricePerKg) : '',
    dynamicEnabled: Boolean(source?.dynamicPriceRule),
    startPrice: source?.dynamicPriceRule ? String(source.dynamicPriceRule.startPrice) : '',
    minPrice: source?.dynamicPriceRule ? String(source.dynamicPriceRule.minPrice) : '',
    dropIntervalHours: source?.dynamicPriceRule
      ? String(source.dynamicPriceRule.dropIntervalHours)
      : '4',
    dropAmount: source?.dynamicPriceRule ? String(source.dynamicPriceRule.dropAmount) : '1000',
    orderDeadline: existingOffer ? toOfferDateTimeLocalValue(existingOffer.orderDeadline) : '',
    pickupScheduleSlots: defaultSlots,
    photos: source?.photos ?? ([] as string[]),
  }
}

export const OFFER_CONDITION_OPTIONS: ReadonlyArray<{
  value: CommodityCondition
  label: string
}> = [
  { value: 'surplus', label: 'Surplus panen' },
  { value: 'grade_b', label: 'Grade B segar' },
  { value: 'imperfect_shape', label: 'Bentuk tidak seragam' },
  { value: 'ripe_urgent', label: 'Matang segera olah' },
]

export function toOfferDateInputValue(
  isoOrDate: string | undefined,
  fallbackOffsetDays = 0
): string {
  if (isoOrDate) {
    const parsed = new Date(isoOrDate)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10)
    }
  }
  return new Date(Date.now() + fallbackOffsetDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

export function toOfferDateTimeLocalValue(
  iso: string | undefined,
  fallbackOffsetHours = 24
): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + fallbackOffsetHours * 60 * 60 * 1000)
  const resolved = Number.isNaN(date.getTime())
    ? new Date(Date.now() + fallbackOffsetHours * 60 * 60 * 1000)
    : date
  const offset = resolved.getTimezoneOffset() * 60 * 1000
  return new Date(resolved.getTime() - offset).toISOString().slice(0, 16)
}

export function DynamicPriceSection({
  enabled,
  startPrice,
  minPrice,
  dropIntervalHours,
  dropAmount,
  onToggle,
  onStartPriceChange,
  onMinPriceChange,
  onIntervalChange,
  onAmountChange,
}: {
  enabled: boolean
  startPrice: string
  minPrice: string
  dropIntervalHours: string
  dropAmount: string
  onToggle: (checked: boolean) => void
  onStartPriceChange: (value: string) => void
  onMinPriceChange: (value: string) => void
  onIntervalChange: (value: string) => void
  onAmountChange: (value: string) => void
}) {
  return (
    <Card size='sm' className='bg-muted/30'>
      <CardContent className='flex flex-col gap-4'>
        <Field orientation='horizontal'>
          <Switch
            id='offer-dynamic-switch'
            checked={enabled}
            onCheckedChange={(checked) => onToggle(Boolean(checked))}
          />
          <FieldLabel htmlFor='offer-dynamic-switch'>
            Aktifkan harga dinamis terjadwal berbasis waktu
          </FieldLabel>
        </Field>

        {enabled && (
          <div className='flex flex-col gap-4'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <Field>
                <FieldLabel htmlFor='dyn-start-price'>Harga awal (IDR)</FieldLabel>
                <Input
                  id='dyn-start-price'
                  type='number'
                  min='100'
                  value={startPrice}
                  onChange={(e) => onStartPriceChange(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor='dyn-min-price'>Harga minimum (IDR)</FieldLabel>
                <Input
                  id='dyn-min-price'
                  type='number'
                  min='100'
                  value={minPrice}
                  onChange={(e) => onMinPriceChange(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor='dyn-interval'>Interval turun (jam)</FieldLabel>
                <Input
                  id='dyn-interval'
                  type='number'
                  min='1'
                  value={dropIntervalHours}
                  onChange={(e) => onIntervalChange(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor='dyn-amount'>Nominal turun (IDR)</FieldLabel>
                <Input
                  id='dyn-amount'
                  type='number'
                  min='100'
                  value={dropAmount}
                  onChange={(e) => onAmountChange(e.target.value)}
                />
              </Field>
            </div>

            {enabled && Number(startPrice) > 0 && Number(minPrice) > 0 && (
              <DynamicPricePreview
                rule={{
                  startPrice: Number(startPrice),
                  minPrice: Number(minPrice),
                  dropIntervalHours: Number(dropIntervalHours) || 1,
                  dropAmount: Number(dropAmount) || 0,
                }}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function ScheduleSlotsEditor({
  slots,
  onChange,
  defaultDate,
}: {
  slots: ScheduleSlot[]
  onChange: (next: ScheduleSlot[]) => void
  defaultDate: string
}) {
  return (
    <Card size='sm'>
      <CardHeader className='flex flex-row flex-wrap items-center justify-between gap-2'>
        <CardTitle className='text-base font-medium'>Slot jadwal pengambilan</CardTitle>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() =>
            onChange([
              ...slots,
              {
                id: createUniqueId('slot-').slice(0, 13),
                date: defaultDate,
                startTime: '13:00',
                endTime: '16:00',
                isAvailable: true,
              },
            ])
          }
        >
          <Plus data-icon='inline-start' aria-hidden='true' />
          <span>Tambah slot</span>
        </Button>
      </CardHeader>

      <CardContent className='flex flex-col gap-3'>
        {slots.map((slot, index) => (
          <Card key={slot.id} size='sm' className='bg-muted/20'>
            <CardContent className='grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto]'>
              <Field>
                <FieldLabel htmlFor={`slot-date-${index}`}>Tanggal</FieldLabel>
                <DatePickerField
                  id={`slot-date-${index}`}
                  value={slot.date}
                  onValueChange={(date) => {
                    const next = [...slots]
                    next[index] = { ...slot, date }
                    onChange(next)
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`slot-start-${index}`}>Jam mulai</FieldLabel>
                <Input
                  id={`slot-start-${index}`}
                  type='time'
                  value={slot.startTime}
                  onChange={(event) => {
                    const next = [...slots]
                    next[index] = { ...slot, startTime: event.target.value }
                    onChange(next)
                  }}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`slot-end-${index}`}>Jam selesai</FieldLabel>
                <Input
                  id={`slot-end-${index}`}
                  type='time'
                  value={slot.endTime}
                  onChange={(event) => {
                    const next = [...slots]
                    next[index] = { ...slot, endTime: event.target.value }
                    onChange(next)
                  }}
                />
              </Field>
              <div className='flex items-end'>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={`Hapus slot ${index + 1}`}
                  disabled={slots.length <= 1}
                  onClick={() => onChange(slots.filter((_, idx) => idx !== index))}
                >
                  <Trash2 aria-hidden='true' />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </CardContent>
    </Card>
  )
}

export function HarvestLotSelector({
  lots,
  selectedLotId,
  onSelectLot,
}: {
  lots: HarvestLot[]
  selectedLotId: string
  onSelectLot: (lotId: string) => void
}) {
  const availableLots = lots.filter((lot) => lot.remainingKg > 0 || lot.id === selectedLotId)
  if (availableLots.length === 0) return null

  const lotItems = [
    { value: '__none__', label: 'Tidak ditautkan (isi manual)' },
    ...availableLots.map((lot) => ({
      value: lot.id,
      label: `${lot.commodityName} · Sisa ${formatWeightKg(lot.remainingKg)}`,
    })),
  ]

  return (
    <Field>
      <FieldLabel htmlFor='offer-harvest-lot-id'>Ambil dari Catatan Panen (Opsional)</FieldLabel>
      <Select
        items={lotItems}
        value={selectedLotId || '__none__'}
        onValueChange={(value) => onSelectLot(value === '__none__' || !value ? '' : value)}
      >
        <SelectTrigger id='offer-harvest-lot-id'>
          <SelectValue placeholder='Pilih lot panen atau isi manual' />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {lotItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <FieldDescription>
        Jika dipilih, stok penawaran akan mengurangi sisa alokasi lot panen secara otomatis.
      </FieldDescription>
    </Field>
  )
}

export function OfferFormActions({
  isSubmitting,
  isPending,
  isVerified,
  onSelectStatus,
}: {
  isSubmitting: boolean
  isPending: boolean
  isVerified: boolean
  onSelectStatus: (status: 'draft' | 'active') => void
}) {
  return (
    <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
      <Button
        type='button'
        variant='outline'
        nativeButton={false}
        render={<Link href='/dashboard/penawaran' />}
      >
        Batal
      </Button>
      <Button
        type='submit'
        variant='outline'
        disabled={isSubmitting || isPending}
        onClick={() => onSelectStatus('draft')}
      >
        <span>Simpan sebagai draf</span>
      </Button>
      <Button
        type='submit'
        disabled={!isVerified || isSubmitting || isPending}
        onClick={() => onSelectStatus('active')}
      >
        {(isSubmitting || isPending) && <Spinner data-icon='inline-start' />}
        <span>Terbitkan penawaran</span>
      </Button>
    </div>
  )
}
