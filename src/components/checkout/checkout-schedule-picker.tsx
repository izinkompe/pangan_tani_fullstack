'use client'

import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatPickupSlotLabel } from '@/lib/data/offer-detail-helpers'
import type { ScheduleSlot } from '@/types/api/offers'

interface CheckoutSchedulePickerProps {
  availableSlots: ReadonlyArray<ScheduleSlot>
  activeSlotId: string
  showSlotError: boolean
  slotError?: string | null
  onSelectedSlotIdChange: (slotId: string) => void
  setSlotTouched: (touched: boolean) => void
}

export function CheckoutSchedulePicker({
  availableSlots,
  activeSlotId,
  showSlotError,
  slotError,
  onSelectedSlotIdChange,
  setSlotTouched,
}: CheckoutSchedulePickerProps) {
  const slotOptions = availableSlots.map((slot) => ({
    value: slot.id,
    label: formatPickupSlotLabel(slot),
  }))
  const selectedSlot = availableSlots.find((slot) => slot.id === activeSlotId)
  const selectedSlotLabel = selectedSlot ? formatPickupSlotLabel(selectedSlot) : undefined

  return (
    <FieldSet data-invalid={showSlotError || undefined}>
      <FieldLegend variant='label'>Jadwal pengambilan</FieldLegend>

      {availableSlots.length === 0 ? (
        <p className='text-sm text-destructive'>Belum ada slot pengambilan tersedia.</p>
      ) : availableSlots.length <= 5 ? (
        <RadioGroup
          value={activeSlotId}
          onValueChange={(value) => {
            onSelectedSlotIdChange(String(value))
            setSlotTouched(true)
          }}
        >
          {availableSlots.map((slot) => {
            const slotInputId = `checkout-slot-${slot.id}`
            return (
              <FieldLabel key={slot.id} htmlFor={slotInputId}>
                <Field orientation='horizontal'>
                  <RadioGroupItem id={slotInputId} value={slot.id} />
                  <FieldContent>
                    <FieldTitle className='text-sm font-medium tabular-nums'>
                      {formatPickupSlotLabel(slot)}
                    </FieldTitle>
                  </FieldContent>
                </Field>
              </FieldLabel>
            )
          })}
        </RadioGroup>
      ) : (
        <Select
          items={slotOptions}
          value={activeSlotId}
          onValueChange={(value) => {
            if (value) {
              onSelectedSlotIdChange(value)
              setSlotTouched(true)
            }
          }}
        >
          <SelectTrigger className='w-full'>
            <SelectValue placeholder='Pilih slot pengambilan'>{selectedSlotLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {availableSlots.map((slot) => (
                <SelectItem key={slot.id} value={slot.id}>
                  {formatPickupSlotLabel(slot)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}

      {showSlotError && <FieldError errors={[{ message: slotError as string }]} />}
    </FieldSet>
  )
}
