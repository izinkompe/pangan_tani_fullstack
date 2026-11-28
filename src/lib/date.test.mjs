import { describe, expect, it } from 'bun:test'
import { formatCalendarDate, getTodayStart, parseCalendarDate } from './date'

describe('date helpers', () => {
  it('round-trips a calendar date through local Date fields', () => {
    const date = parseCalendarDate('2028-02-29')

    expect(date).toEqual(new Date(2028, 1, 29))
    expect(formatCalendarDate(date)).toBe('2028-02-29')
  })

  it('rejects empty, invalid, and non-date-only values', () => {
    for (const value of ['', '2026-02-29', '2026-02', '2026-02-01T23:00:00Z']) {
      expect(parseCalendarDate(value)).toBeUndefined()
    }
  })

  it('returns midnight date for today', () => {
    const today = getTodayStart()
    expect(today.getHours()).toBe(0)
    expect(today.getMinutes()).toBe(0)
    expect(today.getSeconds()).toBe(0)
    expect(today.getMilliseconds()).toBe(0)
  })
})
