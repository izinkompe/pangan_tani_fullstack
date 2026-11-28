'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MapPin } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'

interface FarmCoordinateMapProps {
  latitude: number
  longitude: number
  onSelectCoordinates: (lat: number, lng: number) => void
}

function subscribeOnlineStatus(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener('online', onStoreChange)
  window.addEventListener('offline', onStoreChange)
  return () => {
    window.removeEventListener('online', onStoreChange)
    window.removeEventListener('offline', onStoreChange)
  }
}

function getOnlineSnapshot() {
  return typeof navigator === 'undefined' ? true : navigator.onLine
}

function getServerOnlineSnapshot() {
  return true
}

export function FarmCoordinateMap({
  latitude,
  longitude,
  onSelectCoordinates,
}: FarmCoordinateMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.CircleMarker | null>(null)
  const callbackRef = useRef(onSelectCoordinates)

  useEffect(() => {
    callbackRef.current = onSelectCoordinates
  }, [onSelectCoordinates])

  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot
  )
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || !isOnline || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return
    }

    let cancelled = false

    async function initMap() {
      try {
        const leafletModule = await import('leaflet')
        if (cancelled || !containerRef.current) return
        const leaflet = leafletModule.default

        if (!mapRef.current) {
          const map = leaflet.map(containerRef.current, {
            center: [latitude, longitude],
            zoom: 14,
            zoomControl: false,
            scrollWheelZoom: false,
          })
          leaflet.control.zoom({ position: 'topright' }).addTo(map)
          leaflet
            .tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
              attribution: '&copy; OpenStreetMap',
              maxZoom: 18,
            })
            .addTo(map)

          const marker = leaflet
            .circleMarker([latitude, longitude], {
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
            callbackRef.current(nextLat, nextLng)
          })

          mapRef.current = map
          markerRef.current = marker
          setMapReady(true)
        }
      } catch {
        if (!cancelled) {
          setMapError('Peta tidak dapat dimuat. Isi koordinat secara manual atau gunakan GPS.')
        }
      }
    }

    void initMap()

    return () => {
      cancelled = true
    }
  }, [isOnline, latitude, longitude])

  useEffect(() => {
    if (
      mapRef.current &&
      markerRef.current &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      markerRef.current.setLatLng([latitude, longitude])
      mapRef.current.setView([latitude, longitude], mapRef.current.getZoom())
    }
  }, [latitude, longitude])

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        markerRef.current = null
      }
    }
  }, [])

  if (!isOnline || mapError) {
    return (
      <Alert>
        <MapPin />
        <AlertTitle>Peta interaktif tidak tersedia</AlertTitle>
        <AlertDescription>
          {mapError ?? 'Perangkat sedang luring. Anda tetap dapat mengisi koordinat secara manual.'}
        </AlertDescription>
      </Alert>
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
