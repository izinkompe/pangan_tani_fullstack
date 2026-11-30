'use client'

import { useEffect, useRef, useState } from 'react'
import type L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { addLeafletTiles } from '@/lib/maps/leaflet-tiles'
import { useOnlineStatus } from '@/lib/maps/use-online-status'

interface OfferAreaMapProps {
  areaLabel: string
  distanceLabel: string | null
  latitude?: number
  longitude?: number
}

interface OfferAreaMapFallbackProps {
  areaLabel: string
  distanceLabel: string | null
  message: string
  onRetry?: () => void
}

function OfferAreaMapFallback({
  areaLabel,
  distanceLabel,
  message,
  onRetry,
}: OfferAreaMapFallbackProps) {
  return (
    <Alert className='border-border bg-muted/40 text-foreground'>
      <MapPin aria-hidden='true' />
      <AlertTitle>Area pengambilan: {areaLabel}</AlertTitle>
      <AlertDescription>
        <p>
          {message}
          {distanceLabel ? ` Perkiraan jarak garis lurus ${distanceLabel}.` : ''}
        </p>
        {onRetry && (
          <Button type='button' variant='outline' size='sm' onClick={onRetry} className='w-fit'>
            Coba muat peta
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}

export function OfferAreaMap({ areaLabel, distanceLabel, latitude, longitude }: OfferAreaMapProps) {
  const isOnline = useOnlineStatus()
  const area = { areaLabel, distanceLabel }

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return (
      <OfferAreaMapFallback
        {...area}
        message='Titik peta belum tersedia untuk penawaran ini. Alamat lengkap terbuka setelah reservasi.'
      />
    )
  }

  if (!isOnline) {
    return (
      <OfferAreaMapFallback
        {...area}
        message='Perangkat sedang luring. Gunakan keterangan area yang tertera.'
      />
    )
  }

  return (
    <OfferAreaMapCanvas
      key={`${latitude}:${longitude}`}
      {...area}
      latitude={latitude}
      longitude={longitude}
    />
  )
}

function OfferAreaMapCanvas({
  areaLabel,
  distanceLabel,
  latitude,
  longitude,
}: Required<OfferAreaMapProps>) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let released = false
    let map: L.Map | undefined

    function releaseMap() {
      released = true
      map?.remove()
      map = undefined
    }

    function showError(message: string) {
      if (released) return
      releaseMap()
      setMapReady(false)
      setMapError(message)
    }

    async function initMap(container: HTMLDivElement) {
      try {
        const { default: leaflet } = await import('leaflet')
        if (released || containerRef.current !== container) return

        map = leaflet.map(container, {
          center: [latitude, longitude],
          zoom: 12,
          zoomControl: false,
          scrollWheelZoom: false,
        })

        leaflet.control.zoom({ position: 'topright' }).addTo(map)
        addLeafletTiles(leaflet, map, 16, () =>
          showError('Peta area sedang tidak dapat dijangkau. Gunakan keterangan area yang tertera.')
        )

        leaflet
          .circle([latitude, longitude], {
            radius: 1500,
            color: '#1b6e4b',
            weight: 2,
            fillColor: '#1b6e4b',
            fillOpacity: 0.16,
          })
          .addTo(map)

        setMapReady(true)
      } catch {
        showError('Peta area gagal dimuat.')
      }
    }

    void initMap(container)
    return releaseMap
  }, [attempt, latitude, longitude])

  if (mapError) {
    return (
      <OfferAreaMapFallback
        areaLabel={areaLabel}
        distanceLabel={distanceLabel}
        message={mapError}
        onRetry={() => {
          setMapError(null)
          setAttempt((previous) => previous + 1)
        }}
      />
    )
  }

  return (
    <div className='relative isolate h-64 w-full overflow-hidden rounded-2xl border border-border bg-muted/40 sm:h-72'>
      {!mapReady && <Skeleton className='absolute inset-0 size-full rounded-none' />}
      <div
        ref={containerRef}
        aria-label={`Perkiraan area pengambilan di ${areaLabel}`}
        className='size-full'
      />
      <div className='pointer-events-none absolute bottom-3 left-3 z-400 rounded-lg border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-xs'>
        Perkiraan area {areaLabel}
        {distanceLabel ? ` (${distanceLabel})` : ''}
      </div>
    </div>
  )
}
