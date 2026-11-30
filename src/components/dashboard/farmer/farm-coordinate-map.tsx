'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { addLeafletTiles } from '@/lib/maps/leaflet-tiles'
import { useOnlineStatus } from '@/lib/maps/use-online-status'

interface FarmCoordinateMapProps {
  latitude: number
  longitude: number
  onSelectCoordinates: (lat: number, lng: number) => void
}

function FarmMapFallback({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert>
      <MapPin aria-hidden='true' />
      <AlertTitle>Peta interaktif tidak tersedia</AlertTitle>
      <AlertDescription>
        <p>{message}</p>
        {onRetry && (
          <Button type='button' variant='outline' size='sm' onClick={onRetry} className='w-fit'>
            Coba muat peta
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}

export function FarmCoordinateMap(props: FarmCoordinateMapProps) {
  const isOnline = useOnlineStatus()
  if (!Number.isFinite(props.latitude) || !Number.isFinite(props.longitude)) return null

  if (!isOnline) {
    return (
      <FarmMapFallback message='Perangkat sedang luring. Anda tetap dapat mengisi koordinat secara manual.' />
    )
  }

  return <FarmCoordinateMapCanvas {...props} />
}

function FarmCoordinateMapCanvas({
  latitude,
  longitude,
  onSelectCoordinates,
}: FarmCoordinateMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.CircleMarker | null>(null)
  const getCoordinates = useEffectEvent((): L.LatLngTuple => [latitude, longitude])
  const selectCoordinates = useEffectEvent(onSelectCoordinates)

  const [attempt, setAttempt] = useState(0)
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let released = false

    function releaseMap() {
      released = true
      const map = mapRef.current
      mapRef.current = null
      markerRef.current = null
      map?.remove()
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

        const coordinates = getCoordinates()
        const map = leaflet.map(container, {
          center: coordinates,
          zoom: 14,
          zoomControl: false,
          scrollWheelZoom: false,
        })
        mapRef.current = map

        leaflet.control.zoom({ position: 'topright' }).addTo(map)
        addLeafletTiles(leaflet, map, 18, () =>
          showError(
            'Peta sedang tidak dapat dijangkau. Isi koordinat secara manual atau gunakan GPS.'
          )
        )

        const marker = leaflet
          .circleMarker(coordinates, {
            radius: 9,
            color: '#047857',
            fillColor: '#10b981',
            fillOpacity: 0.75,
            weight: 2,
          })
          .addTo(map)

        map.on('click', (event: L.LeafletMouseEvent) => {
          const nextLat = Number(event.latlng.lat.toFixed(5))
          const nextLng = Number(event.latlng.lng.toFixed(5))
          marker.setLatLng([nextLat, nextLng])
          selectCoordinates(nextLat, nextLng)
        })

        markerRef.current = marker
        setMapReady(true)
      } catch {
        showError('Peta gagal dimuat. Isi koordinat secara manual atau gunakan GPS.')
      }
    }

    void initMap(container)
    return releaseMap
  }, [attempt])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markerRef.current?.setLatLng([latitude, longitude])
    map.setView([latitude, longitude], map.getZoom())
  }, [latitude, longitude])

  if (mapError) {
    return (
      <FarmMapFallback
        message={mapError}
        onRetry={() => {
          setMapError(null)
          setAttempt((previous) => previous + 1)
        }}
      />
    )
  }

  return (
    <div className='relative h-56 w-full overflow-hidden rounded-lg border border-border bg-muted'>
      {!mapReady && <Skeleton className='absolute inset-0 size-full' />}
      <div
        ref={containerRef}
        aria-label='Peta pemilihan titik koordinat kebun'
        className='size-full'
      />
    </div>
  )
}
