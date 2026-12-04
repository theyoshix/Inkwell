import { describe, expect, it } from 'vitest'
import { fromDay, monthGrid, shiftDays, shiftMonths, toDay, weekStartFor } from './calendar'

describe('calendar', () => {
  it('round-trips days and rejects impossible dates', () => {
    expect(toDay(new Date(2026, 10, 28))).toBe('2026-11-28')
    expect(fromDay('2026-02-29')).toBeNull()
    expect(fromDay('2028-02-29')?.getDate()).toBe(29)
    expect(fromDay('28/11/2026')).toBeNull()
  })

  it('steps days across months and years', () => {
    expect(shiftDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('steps months, clamping to the last day', () => {
    expect(shiftMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(shiftMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(shiftMonths('2026-11-15', -12)).toBe('2025-11-15')
    expect(shiftMonths('2026-12-10', 1)).toBe('2027-01-10')
  })

  it('lays out six full weeks from the chosen week start', () => {
    // November 2026 starts on a Sunday.
    const sunday = monthGrid('2026-11-28', 0)
    expect(sunday).toHaveLength(42)
    expect(sunday[0]).toEqual({ day: '2026-11-01', inMonth: true })
    expect(sunday[30]).toEqual({ day: '2026-12-01', inMonth: false })

    const monday = monthGrid('2026-11-28', 1)
    expect(monday[0]).toEqual({ day: '2026-10-26', inMonth: false })
    expect(monday[6]).toEqual({ day: '2026-11-01', inMonth: true })
  })

  it('knows common week starts and falls back to Sunday', () => {
    expect([0, 1]).toContain(weekStartFor('en-US'))
    expect(weekStartFor('not a locale!!')).toBe(0)
  })
})
