import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { summarizeOrderActions } from './order-action-center'

function makeOrder(overrides = {}) {
  return {
    id: 'ord-1',
    offerId: 'off-1',
    buyerId: 'buyer-1',
    farmerId: 'farmer-1',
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

describe('summarizeOrderActions', () => {
  it('categorizes processing, today pickups, open complaints, and pending restock orders', () => {
    const orders = [
      makeOrder({ id: 'o1', status: 'processing' }),
      makeOrder({ id: 'o2', status: 'ready_for_pickup' }),
      makeOrder({ id: 'o3', status: 'cancelled' }),
      makeOrder({ id: 'o4', status: 'cancelled', restockDecision: 'restocked' }),
      makeOrder({ id: 'o5', status: 'pending_payment' }),
    ]
    const complaints = [
      { id: 'c1', status: 'open' },
      { id: 'c2', status: 'resolved' },
    ]

    const summary = summarizeOrderActions(orders, complaints, '2026-11-28')
    assert.deepEqual(
      summary.pendingProcessing.map((o) => o.id),
      ['o1']
    )
    assert.deepEqual(
      summary.upcomingTodayPickups.map((o) => o.id),
      ['o1', 'o2']
    )
    assert.deepEqual(
      summary.pendingRestock.map((o) => o.id),
      ['o3']
    )
    assert.deepEqual(
      summary.openComplaints.map((c) => c.id),
      ['c1']
    )
  })
})
