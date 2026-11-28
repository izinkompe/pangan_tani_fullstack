import { describe, expect, test } from 'bun:test'
import { addLeafletTiles } from './leaflet-tiles'

function createTileLayer() {
  const handlers = new Map()
  const layer = {
    on(event, handler) {
      handlers.set(event, handler)
      return this
    },
    addTo() {},
  }
  return {
    leaflet: { tileLayer: () => layer },
    emit: (event) => handlers.get(event)(),
  }
}

describe('addLeafletTiles', () => {
  test('reports unavailability after the initial batch settles, even for a single tile', async () => {
    const { leaflet, emit } = createTileLayer()
    let failures = 0
    addLeafletTiles(leaflet, {}, 18, () => failures++)

    emit('loading')
    emit('tileerror')
    await Promise.resolve()
    expect(failures).toBe(0)

    emit('load')
    expect(failures).toBe(0)
    await Promise.resolve()
    expect(failures).toBe(1)
  })

  test('keeps the map available when a tile succeeds alongside failed tiles', async () => {
    const { leaflet, emit } = createTileLayer()
    let failures = 0
    addLeafletTiles(leaflet, {}, 18, () => failures++)

    emit('loading')
    emit('tileerror')
    emit('tileload')
    emit('load')
    await Promise.resolve()

    expect(failures).toBe(0)
  })
})
