'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronLeft, ChevronRight, LocateFixed, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  defaultLocation,
  findNearestLocation,
  provinceGroups,
  type HarvestRegion,
  type ProvinceGroup,
  type SelectedLocation,
} from '@/lib/data/regions'
import { getGeolocationErrorMessage, requestCurrentPosition } from '@/lib/geolocation'
import { cn } from '@/lib/utils'

export { defaultLocation, type SelectedLocation }

interface LocationPickerProps {
  selected: SelectedLocation
  onSelect: (location: SelectedLocation) => void
  variant?: 'banner' | 'primary' | 'secondary' | 'overlay' | 'overlay-pill'
}

export function LocationPicker({ selected, onSelect, variant = 'banner' }: LocationPickerProps) {
  const [open, setOpen] = useState(false)
  const [activeProvinceId, setActiveProvinceId] = useState<string>(selected.provinceId)
  const [mobileStep, setMobileStep] = useState<'province' | 'region'>('province')
  const [locating, setLocating] = useState(false)
  const [locationMessage, setLocationMessage] = useState<string | null>(null)
  const popupRef = useRef<HTMLDivElement>(null)

  const activeProvince =
    provinceGroups.find((province) => province.id === activeProvinceId) ?? provinceGroups[0]
  const activeProvinceTotal = activeProvince.regions.reduce((sum, region) => sum + region.count, 0)

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) {
      setActiveProvinceId(selected.provinceId)
      setMobileStep('province')
    }
  }

  function handleSelectProvince(provinceId: string) {
    setActiveProvinceId(provinceId)
    setMobileStep('region')
  }

  function handleSelectRegion(province: ProvinceGroup, region: HarvestRegion | null) {
    const nextLocation: SelectedLocation = region
      ? { provinceId: province.id, regionId: region.id, label: region.name }
      : { provinceId: province.id, regionId: null, label: `Semua ${province.name}` }

    onSelect(nextLocation)
    setActiveProvinceId(province.id)
    setLocationMessage(null)
    setOpen(false)
  }

  async function handleDetectLocation() {
    setLocating(true)
    setLocationMessage(null)

    const result = await requestCurrentPosition()
    if (!result.ok) {
      setLocating(false)
      setLocationMessage(getGeolocationErrorMessage(result.reason, 'buyer'))
      return
    }

    const nearest = findNearestLocation(result.latitude, result.longitude)
    onSelect(nearest)
    setActiveProvinceId(nearest.provinceId)
    setLocating(false)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            aria-label={`Pilih lokasi panen, saat ini ${selected.label}`}
            className={cn(
              'h-auto min-h-0 min-w-0 gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium',
              variant === 'secondary' &&
                'min-h-10 bg-secondary text-secondary-foreground pointer-coarse:min-h-11 hover:bg-secondary/80',
              variant === 'banner' && 'min-h-9 text-secondary-foreground hover:bg-foreground/5',
              variant === 'primary' &&
                'min-h-10 text-primary-foreground/95 pointer-coarse:min-h-11 hover:bg-primary-foreground/10 hover:text-primary-foreground focus-visible:ring-primary-foreground/40',
              variant === 'overlay' &&
                'min-h-9 text-white/95 hover:bg-white/15 hover:text-white focus-visible:ring-white/60',
              variant === 'overlay-pill' &&
                'min-h-10 bg-white/15 text-white backdrop-blur-xs pointer-coarse:min-h-11 hover:bg-white/25 focus-visible:ring-white/60'
            )}
          />
        }
      >
        <MapPin className='size-4 shrink-0' aria-hidden='true' />
        <span
          className={cn(
            'truncate',
            variant === 'secondary' || variant === 'overlay-pill'
              ? 'max-w-28 sm:max-w-44'
              : 'max-w-48'
          )}
        >
          {selected.label}
        </span>
        <ChevronDown
          className={cn('size-4 shrink-0 transition-transform duration-150', open && 'rotate-180')}
          aria-hidden='true'
        />
      </PopoverTrigger>

      <PopoverContent
        ref={popupRef}
        align={variant === 'secondary' || variant === 'overlay-pill' ? 'start' : 'end'}
        sideOffset={8}
        positionMethod='fixed'
        initialFocus={popupRef}
        className='w-[calc(100vw-2rem)] max-w-sm gap-0 overflow-hidden p-0 sm:w-[34rem] sm:max-w-none'
      >
        <div className='hidden grid-cols-2 border-b border-border sm:grid'>
          <div className='px-4 py-3 text-sm font-semibold text-foreground'>Provinsi</div>
          <div className='border-l border-border px-4 py-3 text-sm font-semibold text-foreground'>
            Wilayah Tani
          </div>
        </div>

        <div className='flex min-h-12 items-center border-b border-border px-4 py-2 sm:hidden'>
          {mobileStep === 'region' ? (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={() => setMobileStep('province')}
              className='h-auto min-h-10 justify-start gap-1.5 py-1 pr-2 pl-0 text-sm font-semibold text-foreground hover:bg-transparent hover:text-primary'
            >
              <ChevronLeft className='size-4.5 shrink-0' aria-hidden='true' />
              <span>{activeProvince.name}</span>
            </Button>
          ) : (
            <span className='text-sm font-semibold text-foreground'>Pilih Provinsi</span>
          )}
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 sm:divide-x sm:divide-border'>
          <ScrollArea
            className={cn('h-64 sm:h-72', mobileStep === 'region' ? 'hidden sm:block' : 'block')}
          >
            <div className='flex flex-col'>
              {provinceGroups.map((province) => {
                const isActive = province.id === activeProvince.id
                return (
                  <Button
                    key={province.id}
                    type='button'
                    variant='ghost'
                    onClick={() => handleSelectProvince(province.id)}
                    onMouseEnter={() => setActiveProvinceId(province.id)}
                    className={cn(
                      'h-auto min-h-11 w-full justify-between rounded-none border-0 border-l-2 px-4 py-2.5 text-left text-sm font-normal',
                      isActive
                        ? 'border-primary bg-primary/10 font-medium text-primary hover:bg-primary/10 hover:text-primary'
                        : 'border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                    )}
                  >
                    <span className='truncate'>{province.name}</span>
                    <ChevronRight className='size-4 shrink-0' aria-hidden='true' />
                  </Button>
                )
              })}
            </div>
          </ScrollArea>

          <ScrollArea
            className={cn('h-64 sm:h-72', mobileStep === 'province' ? 'hidden sm:block' : 'block')}
          >
            <div className='flex flex-col'>
              <Button
                type='button'
                variant='ghost'
                onClick={() => handleSelectRegion(activeProvince, null)}
                className={cn(
                  'h-auto min-h-11 w-full justify-between gap-2 rounded-none px-4 py-2.5 text-left text-sm font-normal hover:bg-muted/60',
                  selected.provinceId === activeProvince.id && selected.regionId === null
                    ? 'bg-muted/70 font-medium text-primary hover:bg-muted/70 hover:text-primary'
                    : 'text-foreground'
                )}
              >
                <span className='truncate'>Semua {activeProvince.name}</span>
                <span className='shrink-0 text-sm tabular-nums text-muted-foreground'>
                  {activeProvinceTotal}
                </span>
              </Button>

              {activeProvince.regions.map((region) => {
                const isSelected =
                  selected.provinceId === activeProvince.id && selected.regionId === region.id
                return (
                  <Button
                    key={region.id}
                    type='button'
                    variant='ghost'
                    onClick={() => handleSelectRegion(activeProvince, region)}
                    className={cn(
                      'h-auto min-h-11 w-full justify-between gap-2 rounded-none px-4 py-2.5 text-left text-sm font-normal hover:bg-muted/60',
                      isSelected
                        ? 'bg-muted/70 font-medium text-primary hover:bg-muted/70 hover:text-primary'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className='truncate'>{region.name}</span>
                    <span className='shrink-0 text-sm tabular-nums text-muted-foreground'>
                      {region.count}
                    </span>
                  </Button>
                )
              })}
            </div>
          </ScrollArea>
        </div>

        <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border px-4 py-2'>
          <Button
            type='button'
            variant='link'
            size='sm'
            onClick={handleDetectLocation}
            disabled={locating}
            className='px-0 text-primary'
          >
            <LocateFixed data-icon='inline-start' aria-hidden='true' />
            <span>{locating ? 'Mendeteksi lokasi...' : 'Gunakan lokasi saat ini'}</span>
          </Button>

          <Link
            href='/pasar'
            onClick={() => setOpen(false)}
            className='inline-flex min-h-10 items-center rounded-sm py-1.5 text-sm font-medium text-muted-foreground transition-colors pointer-coarse:min-h-11 hover:text-foreground hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          >
            Daftar lengkap wilayah
          </Link>
        </div>

        {locationMessage && (
          <div className='border-t border-border bg-muted/50 px-4 py-2.5 text-sm text-muted-foreground'>
            {locationMessage}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
