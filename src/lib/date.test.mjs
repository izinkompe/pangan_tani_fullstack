import { describe, expect, it } from 'bun:test'
import { getTodayStart } from './date'

describe('date helpers', () => {
  it('returns midnight date for today', () => {
    const today = getTodayStart()
    expect(today.getHours()).toBe(0)
    expect(today.getMinutes()).toBe(0)
    expect(today.getSeconds()).toBe(0)
    expect(today.getMilliseconds()).toBe(0)
  })
})
