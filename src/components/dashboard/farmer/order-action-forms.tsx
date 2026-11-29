'use client'

import { useForm } from '@tanstack/react-form'
import { AlertCircle, CalendarClock, RotateCcw } from 'lucide-react'
import { getFieldErrorMessages } from '@/components/auth/farmer/farmer-form-helpers'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { DatePickerField } from '@/components/ui/date-picker'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useFarmerProposeOrderSchedule, useFarmerRestockDecision } from '@/hooks/api/use-farmer'
import {
  FarmerProposeScheduleRequestSchema,
  FarmerRestockDecisionRequestSchema,
  type FarmerRestockDecisionRequest,
  type Order,
} from '@/types/api/orders'

export function ScheduleProposalForm({
  order,
  onSuccess,
}: {
  order: Order
  onSuccess: (msg: string) => void
}) {
  const proposeSchedule = useFarmerProposeOrderSchedule(order.id)

  const form = useForm({
    defaultValues: {
      date: order.proposedScheduleSlot?.date ?? order.scheduleSlot.date,
      startTime: order.proposedScheduleSlot?.startTime ?? order.scheduleSlot.startTime,
      endTime: order.proposedScheduleSlot?.endTime ?? order.scheduleSlot.endTime,
      reason: '',
    },
    validators: {
      onSubmit: FarmerProposeScheduleRequestSchema,
    },
    onSubmit: async ({ value }) => {
      await proposeSchedule.mutateAsync({
        date: value.date,
        startTime: value.startTime,
        endTime: value.endTime,
        reason: value.reason.trim(),
      })
      form.reset()
      onSuccess('Usulan jadwal pengambilan baru telah dikirim ke pembeli.')
    },
  })

  return (
    <Card size='sm' className='bg-muted/20'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-base'>
          <CalendarClock className='icon-sm text-primary' aria-hidden='true' />
          <span>Usulkan jadwal pengambilan baru</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className='flex flex-col gap-4'
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          {proposeSchedule.isError && (
            <Alert variant='destructive'>
              <AlertCircle />
              <AlertDescription>{proposeSchedule.error.message}</AlertDescription>
            </Alert>
          )}

          <FieldGroup>
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
              <form.Field name='date'>
                {(field) => {
                  const errors = getFieldErrorMessages(field.state.meta.errors)
                  const isInvalid = field.state.meta.isTouched && errors.length > 0
                  return (
                    <Field data-invalid={isInvalid || undefined}>
                      <FieldLabel htmlFor='prop-date'>Tanggal</FieldLabel>
                      <DatePickerField
                        id='prop-date'
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onValueChange={field.handleChange}
                        aria-invalid={isInvalid || undefined}
                      />
                      {isInvalid && <FieldError errors={errors} />}
                    </Field>
                  )
                }}
              </form.Field>
              <form.Field name='startTime'>
                {(field) => {
                  const errors = getFieldErrorMessages(field.state.meta.errors)
                  const isInvalid = field.state.meta.isTouched && errors.length > 0
                  return (
                    <Field data-invalid={isInvalid || undefined}>
                      <FieldLabel htmlFor='prop-start'>Jam mulai</FieldLabel>
                      <Input
                        id='prop-start'
                        type='time'
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid || undefined}
                      />
                      {isInvalid && <FieldError errors={errors} />}
                    </Field>
                  )
                }}
              </form.Field>
              <form.Field name='endTime'>
                {(field) => {
                  const errors = getFieldErrorMessages(field.state.meta.errors)
                  const isInvalid = field.state.meta.isTouched && errors.length > 0
                  return (
                    <Field data-invalid={isInvalid || undefined}>
                      <FieldLabel htmlFor='prop-end'>Jam selesai</FieldLabel>
                      <Input
                        id='prop-end'
                        type='time'
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid || undefined}
                      />
                      {isInvalid && <FieldError errors={errors} />}
                    </Field>
                  )
                }}
              </form.Field>
            </div>

            <form.Field name='reason'>
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor='prop-reason'>Alasan perubahan jadwal</FieldLabel>
                    <Textarea
                      id='prop-reason'
                      rows={2}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(e) => field.handleChange(e.target.value)}
                      placeholder='Contoh: Hujan deras menunda panen blok utara hingga siang'
                      maxLength={300}
                      aria-invalid={isInvalid || undefined}
                    />
                    {isInvalid && <FieldError errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>
          </FieldGroup>

          <div className='flex justify-end'>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button
                  type='submit'
                  size='sm'
                  disabled={isSubmitting || proposeSchedule.isPending}
                >
                  {(isSubmitting || proposeSchedule.isPending) && (
                    <Spinner data-icon='inline-start' />
                  )}
                  <span>Kirim usulan jadwal</span>
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export function RestockDecisionForm({
  order,
  onSuccess,
}: {
  order: Order
  onSuccess: (msg: string) => void
}) {
  const restockMutation = useFarmerRestockDecision(order.id)

  const form = useForm({
    defaultValues: {
      decision: 'restocked',
      note: '',
    } as FarmerRestockDecisionRequest,
    validators: {
      onSubmit: FarmerRestockDecisionRequestSchema,
    },
    onSubmit: async ({ value }) => {
      await restockMutation.mutateAsync({
        decision: value.decision,
        note: value.note?.trim() || undefined,
      })
      onSuccess(
        value.decision === 'restocked'
          ? 'Stok pesanan batal dikembalikan ke stok tersedia.'
          : 'Stok pesanan batal dicatat tidak dikembalikan ke katalog.'
      )
    },
  })

  return (
    <Card size='sm' className='bg-muted/20'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-base'>
          <RotateCcw className='icon-sm text-primary' aria-hidden='true' />
          <span>Konfirmasi kelayakan stok pasca-pembatalan</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className='flex flex-col gap-4'
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          {restockMutation.isError && (
            <Alert variant='destructive'>
              <AlertCircle />
              <AlertDescription>{restockMutation.error.message}</AlertDescription>
            </Alert>
          )}

          <FieldGroup>
            <form.Field name='decision'>
              {(field) => (
                <Field>
                  <FieldLabel>
                    Tindakan untuk {order.quantityKg.toLocaleString('id-ID')} kg
                  </FieldLabel>
                  <ToggleGroup
                    value={[field.state.value]}
                    onValueChange={(values) => {
                      const next = values[0]
                      if (next === 'restocked' || next === 'discarded') {
                        field.handleChange(next)
                      }
                    }}
                    variant='outline'
                    className='flex-wrap justify-start'
                  >
                    <ToggleGroupItem value='restocked'>Kembalikan ke stok tersedia</ToggleGroupItem>
                    <ToggleGroupItem value='discarded'>
                      Jangan kembalikan (kondisi menurun)
                    </ToggleGroupItem>
                  </ToggleGroup>
                </Field>
              )}
            </form.Field>

            <form.Field name='note'>
              {(field) => (
                <Field>
                  <FieldLabel htmlFor='restock-note'>Catatan kondisi barang (opsional)</FieldLabel>
                  <Input
                    id='restock-note'
                    value={field.state.value ?? ''}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder='Contoh: Masih segar disimpan di ruang sejuk'
                    maxLength={240}
                  />
                </Field>
              )}
            </form.Field>
          </FieldGroup>

          <div className='flex justify-end'>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button
                  type='submit'
                  size='sm'
                  disabled={isSubmitting || restockMutation.isPending}
                >
                  {(isSubmitting || restockMutation.isPending) && (
                    <Spinner data-icon='inline-start' />
                  )}
                  <span>Simpan keputusan stok</span>
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
