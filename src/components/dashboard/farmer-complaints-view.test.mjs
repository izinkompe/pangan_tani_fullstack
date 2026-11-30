import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { filterFarmerComplaints } from './farmer-complaints-view'

const COMPLAINTS = [
  { id: 'c1', status: 'open' },
  { id: 'c2', status: 'in_investigation' },
  { id: 'c3', status: 'resolved' },
  { id: 'c4', status: 'closed' },
]

describe('filterFarmerComplaints', () => {
  it('filters complaints into open and resolved tabs', () => {
    assert.equal(filterFarmerComplaints(COMPLAINTS, 'all').length, 4)
    assert.deepEqual(
      filterFarmerComplaints(COMPLAINTS, 'open').map((c) => c.id),
      ['c1', 'c2']
    )
    assert.deepEqual(
      filterFarmerComplaints(COMPLAINTS, 'resolved').map((c) => c.id),
      ['c3', 'c4']
    )
  })
})
