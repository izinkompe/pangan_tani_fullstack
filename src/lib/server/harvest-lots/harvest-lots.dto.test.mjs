import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  HarvestLotIdParamsSchema,
  SaveHarvestLotBodySchema,
  toHarvestLotDTO,
} from './harvest-lots.dto'

describe('harvest-lots.dto', () => {
  it('validates HarvestLotIdParamsSchema with UUID', () => {
    const valid = HarvestLotIdParamsSchema.safeParse({
      id: '11111111-1111-4111-8111-111111111111',
    })
    assert.equal(valid.success, true)

    const invalid = HarvestLotIdParamsSchema.safeParse({ id: 'not-a-uuid' })
    assert.equal(invalid.success, false)
  })

  it('validates SaveHarvestLotBodySchema weights and required fields', () => {
    const valid = SaveHarvestLotBodySchema.safeParse({
      farmId: '11111111-1111-4111-8111-111111111111',
      commodityName: 'Tomat Merah',
      category: 'Sayur Buah',
      condition: 'surplus',
      harvestDate: '2026-11-28T08:00:00.000Z',
      totalHarvestedKg: 50.25,
      notes: 'Panen pagi hari',
    })
    assert.equal(valid.success, true)

    const zeroWeight = SaveHarvestLotBodySchema.safeParse({
      commodityName: 'Tomat Merah',
      category: 'Sayur Buah',
      condition: 'surplus',
      harvestDate: '2026-11-28T08:00:00.000Z',
      totalHarvestedKg: 0,
    })
    assert.equal(zeroWeight.success, false)
  })

  it('maps HarvestLotRow to HarvestLotDTO and computes remainingKg', () => {
    const dto = toHarvestLotDTO({
      id: 'lot-1',
      farmerId: 'farmer-1',
      farmId: 'farm-1',
      farmName: 'Kebun Lembang',
      commodityName: 'Tomat Merah',
      category: 'Sayur Buah',
      condition: 'surplus',
      harvestDate: new Date('2026-11-28T08:00:00.000Z'),
      totalHarvestedKg: '100.000',
      allocatedKg: '35.500',
      notes: null,
      createdAt: new Date('2026-11-28T08:00:00.000Z'),
      updatedAt: new Date('2026-11-28T09:00:00.000Z'),
    })

    assert.equal(dto.totalHarvestedKg, 100)
    assert.equal(dto.allocatedKg, 35.5)
    assert.equal(dto.remainingKg, 64.5)
    assert.equal(dto.farmName, 'Kebun Lembang')
    assert.equal(dto.notes, undefined)
  })
})
