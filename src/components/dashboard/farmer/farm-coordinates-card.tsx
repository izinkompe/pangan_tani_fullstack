'use client'

import type { ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { LocateFixed } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { getFieldErrorMessages } from '@/lib/form-errors'

const FarmCoordinateMap = dynamic(
  () => import('./farm-coordinate-map').then((mod) => mod.FarmCoordinateMap),
  {
    ssr: false,
    loading: () => <Skeleton className='h-56 w-full rounded-lg' />,
  }
)

const COORDINATE_FIELDS = [
  {
    name: 'latitude',
    id: 'farm-form-lat',
    label: 'Latitude',
    placeholder: 'Contoh: -6.8167',
  },
  {
    name: 'longitude',
    id: 'farm-form-lng',
    label: 'Longitude',
    placeholder: 'Contoh: 107.6167',
  },
] as const

interface CoordinateFieldApi {
  name: string
  state: { value: string; meta: { isTouched: boolean; errors: unknown[] } }
  handleBlur: () => void
  handleChange: (val: string) => void
}

interface FarmCoordinatesForm {
  Field: (props: {
    name: 'latitude' | 'longitude'
    children: (field: CoordinateFieldApi) => ReactNode
  }) => ReactNode | Promise<ReactNode>
  Subscribe: (props: {
    selector: (state: { values: { latitude: string; longitude: string } }) => {
      latitude: string
      longitude: string
    }
    children: (coords: { latitude: string; longitude: string }) => ReactNode
  }) => ReactNode | Promise<ReactNode>
  setFieldValue: (field: 'latitude' | 'longitude', value: string) => void
}

interface FarmCoordinatesCardProps {
  form: FarmCoordinatesForm
  gpsStatus: string | null
  locating: boolean
  onDetectGps: () => void
}

export function FarmCoordinatesCard({
  form,
  gpsStatus,
  locating,
  onDetectGps,
}: FarmCoordinatesCardProps) {
  return (
    <Card size='sm' className='bg-muted/30'>
      <CardContent className='flex flex-col gap-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <span className='text-sm font-medium text-foreground'>Koordinat titik ambil</span>
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={locating}
            onClick={onDetectGps}
          >
            {locating ? (
              <Spinner data-icon='inline-start' />
            ) : (
              <LocateFixed data-icon='inline-start' aria-hidden='true' />
            )}
            <span>Gunakan lokasi perangkat</span>
          </Button>
        </div>
        {gpsStatus && <p className='text-meta text-muted-foreground'>{gpsStatus}</p>}
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
          {COORDINATE_FIELDS.map((coord) => (
            <form.Field key={coord.name} name={coord.name}>
              {(field) => {
                const errors = getFieldErrorMessages(field.state.meta.errors)
                const isInvalid = field.state.meta.isTouched && errors.length > 0
                return (
                  <Field data-invalid={isInvalid || undefined}>
                    <FieldLabel htmlFor={coord.id}>{coord.label}</FieldLabel>
                    <Input
                      id={coord.id}
                      name={field.name}
                      type='number'
                      step='0.00001'
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      placeholder={coord.placeholder}
                      aria-invalid={isInvalid || undefined}
                    />
                    {isInvalid && <FieldError errors={errors} />}
                  </Field>
                )
              }}
            </form.Field>
          ))}
        </div>
        <form.Subscribe
          selector={(state) => ({
            latitude: state.values.latitude,
            longitude: state.values.longitude,
          })}
        >
          {(coords) => {
            const lat = Number(coords.latitude)
            const lng = Number(coords.longitude)
            const valid =
              coords.latitude.trim() !== '' &&
              coords.longitude.trim() !== '' &&
              Number.isFinite(lat) &&
              Number.isFinite(lng)
            if (!valid) return null
            return (
              <FarmCoordinateMap
                latitude={lat}
                longitude={lng}
                onSelectCoordinates={(nextLat, nextLng) => {
                  form.setFieldValue('latitude', String(nextLat))
                  form.setFieldValue('longitude', String(nextLng))
                }}
              />
            )
          }}
        </form.Subscribe>
        <p className='text-meta text-muted-foreground'>
          Koordinat presisi tidak ditampilkan di katalog publik.
        </p>
      </CardContent>
    </Card>
  )
}
