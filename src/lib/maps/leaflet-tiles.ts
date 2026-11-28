import type L from 'leaflet'

export function addLeafletTiles(
  leaflet: typeof L,
  map: L.Map,
  maxZoom: number,
  onUnavailable: () => void
) {
  let loadedTile = false
  let failedTile = false

  leaflet
    .tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom,
    })
    .on('loading', () => {
      failedTile = false
    })
    .on('tileload', () => {
      loadedTile = true
    })
    .on('tileerror', () => {
      failedTile = true
    })
    .on('load', () => {
      if (failedTile && !loadedTile) queueMicrotask(onUnavailable)
    })
    .addTo(map)
}
