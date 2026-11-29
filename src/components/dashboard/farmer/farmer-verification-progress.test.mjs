import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { getVerificationStepIndex } from './farmer-verification-progress'

describe('getVerificationStepIndex', () => {
  it('maps verification statuses to progress step indices', () => {
    assert.equal(getVerificationStepIndex('pending'), 1)
    assert.equal(getVerificationStepIndex('under_review'), 2)
    assert.equal(getVerificationStepIndex('revision_needed'), 2)
    assert.equal(getVerificationStepIndex('rejected'), 2)
    assert.equal(getVerificationStepIndex('approved'), 3)
  })
})
