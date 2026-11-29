import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { groupPickupOrders } from './daily-pickup-schedule'

function makeOrder(overrides = {}) {
  return {
    id: 'ord-1',
    offerId: 'off-1',
    buyerId: 'buyer-1',
    farmerId: 'farmer-1',
    farmId: 'farm-1',
    status: 'processing',
    commodityName: 'Tomat',
    pricePerKg: 10000,
    quantityKg: 5,
    totalPrice: 50000,
    scheduleSlot: { id: 'slot-1', date: '2026-11-28', startTime: '08:00', endTime: '11:00' },
    pickupLocation: { address: 'Kebun Atas', latitude: -6.8, longitude: 107.6 },
    bankAccount: { bankName: 'BCA', accountNumber: '12345678', accountHolderName: 'Budi' },
    paymentDeadline: '2026-11-28T12:00:00.000Z',
    createdAt: '2026-11-28T06:00:00.000Z',
    updatedAt: '2026-11-28T06:00:00.000Z',
    ...overrides,
  }
}

describe('groupPickupOrders', () => {
  it('filters by date and farmId and groups orders chronologically by time slot and address', () => {
    const orders = [
      makeOrder({
        id: 'late',
        scheduleSlot: { id: 's2', date: '2026-11-28', startTime: '13:00', endTime: '16:00' },
      }),
      makeOrder({ id: 'early-1' }),
      makeOrder({ id: 'early-2' }),
      makeOrder({ id: 'other-farm', farmId: 'farm-2' }),
      makeOrder({ id: 'unpaid', status: 'pending_payment' }),
    ]

    const groups = groupPickupOrders(orders, '2026-11-28', 'farm-1')
    assert.equal(groups.length, 2)
    assert.equal(groups[0].timeRange, '08:00–11:00')
    assert.equal(groups[0].orders.length, 2)
    assert.equal(groups[1].timeRange, '13:00–16:00')
    assert.equal(groups[1].orders.length, 1)
  })
})
