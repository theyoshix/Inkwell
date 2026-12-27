// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  globalThis.fetch = (() => Promise.reject(new TypeError('Failed to fetch'))) as typeof fetch
})

import { joinSeries, newBookOf, newSeries, splitSeries } from '@/domain/series'
import type { Project, StoryCalendar } from '@/domain/types'
import { buildContext } from '@/features/ai/context/buildContext'
import { chapterLabel } from '@/features/bookRead/bookRead'
import { useProjectStore } from '@/features/project/projectStore'
import { createProjectFromTemplate } from '@/features/project/templates'
import { isExtraWord } from '@/features/spellcheck/spellStore'
import { ageAt, CALENDAR_STARTS, calendarOf, changeCalendar, chapterDate, codexWithAges, dateOfDay, dayOfDate, onWeekday, parseBorn, parseDate, parseDayAsDate, startOn, storyDate, yearLength } from './calendar'

const calendar: StoryCalendar = {
  months: [{ id: 'thaw', name: 'Thaw', days: 40 }, { id: 'high', name: 'High Sun', days: 50 }, { id: 'frost', name: 'Frostfall', days: 30 }],
  weekdays: ['Moonday', 'Ashday', 'Restday'],
  weekdayShift: 0,
  era: 'AC',
}
/** Story day 1 is Moonday 5 Frostfall 412. */
function book(): Project {
  const p = structuredClone(createProjectFromTemplate('sample', 'The Ember Lantern', 'Ana'))
  return onWeekday({ ...p, calendar: structuredClone(calendar), dayOne: { year: 412, month: 'frost', day: 5 } }, 0)
}

describe('story days as dates', () => {
  const p = book()
  it('read as dates, across months, years and before the start', () => {
    expect(storyDate(p, 1)).toBe('Moonday 5 Frostfall 412 AC')
    expect(storyDate(p, 2.5)).toBe('Ashday 6 Frostfall 412 AC')
    expect(storyDate(p, 26)).toBe('Ashday 30 Frostfall 412 AC')
    expect(storyDate(p, 27)).toBe('Restday 1 Thaw 413 AC')
    expect(storyDate(p, 0)).toBe('Restday 4 Frostfall 412 AC')
    expect(storyDate(p, -4)).toBe('Ashday 50 High Sun 412 AC')
    expect(storyDate(p, undefined)).toBeNull()
    expect(storyDate({}, 5)).toBeNull()
    expect(calendarOf({ calendar: { ...calendar, months: [] } })).toBeNull()
  })
  it('go to a date and back, below year 0 too', () => {
    for (let d = -60_000; d < 60_000; d += 377) expect(dayOfDate(p, dateOfDay(p, d)!)).toBe(d)
    expect(storyDate(p, -120 * 412 - 100)).toContain('−')
  })
  it('stay as they are when the calendar changes, story day 1 on its weekday', () => {
    const longer = changeCalendar(p, { months: calendar.months.map((m) => (m.id === 'thaw' ? { ...m, days: 41 } : m)) })
    expect(storyDate(longer, 1)).toBe('Moonday 5 Frostfall 412 AC')
    expect(longer.chapters).toBe(p.chapters)
    expect(storyDate(startOn(p, { year: 9, month: 'thaw', day: 1 }), 1)).toBe('Moonday 1 Thaw 9 AC')
    expect(storyDate(changeCalendar(p, { months: calendar.months.slice(0, 2) }), 1)).toBe('Moonday 1 Thaw 412 AC')
    expect(storyDate(changeCalendar(p, { weekdays: [] }), 1)).toBe('5 Frostfall 412 AC')
  })
  it('has calendars to start from', () => {
    expect(CALENDAR_STARTS.map((s) => yearLength(s.make()))).toEqual([360, 360, 365])
  })
})

describe('dates as typed', () => {
  const p = book()
  it('are read in any order, with enough of the month to tell', () => {
    const date = { month: 'frost', day: 12, year: 412 }
    for (const t of ['12 Frostfall 412', 'Frostfall 12, 412 AC', 'Moonday 12th frost 412', '12 f 412']) expect(parseDate(calendar, t), t).toEqual(date)
    expect(parseDate(calendar, 'high sun 3')).toEqual({ month: 'high', day: 3 })
    for (const t of ['31 Frostfall 412', '0 Thaw 1', 'soon', '12 Harvest 3', '412', '', '1 Thaw 2 3']) expect(parseDate(calendar, t), t).toBeNull()
  })
  it('give a story day; without a year, the first from the start on', () => {
    expect(parseDayAsDate(p, '6 Frostfall 412')).toBe(2)
    expect(parseDayAsDate(p, '6 Frostfall')).toBe(2)
    expect(parseDayAsDate(p, '1 Thaw')).toBe(27)
    expect(parseDayAsDate(p, '1 Thaw 412')).toBe(-93)
    expect(parseDayAsDate(p, 'later')).toBeUndefined()
    expect(parseDayAsDate({}, '1 Thaw')).toBeUndefined()
  })
  it('say when someone was born', () => {
    const now = dateOfDay(p, 1)!
    expect(parseBorn(calendar, '3 Thaw 389', now)).toEqual({ month: 'thaw', day: 3, year: 389 })
    expect(parseBorn(calendar, '389 AC', now)).toEqual({ year: 389 })
    expect(parseBorn(calendar, 'aged 24', now)).toEqual({ year: 388 })
    expect(parseBorn(calendar, '3 Thaw', now)).toBeNull()
    expect(parseBorn({ ...calendar, era: '(late' }, '389 (late', now)).toEqual({ year: 389 })
  })
})

describe('ages', () => {
  const p = book()
  const [first, second] = p.chapterOrder
  p.chapters[first].storyDay = 0
  p.chapters[second].storyDay = 1
  p.chapters[second].storyTime = 'dusk'
  it('follow from the birth day and the chapter’s', () => {
    const born = { year: 388, month: 'frost', day: 5 }
    expect(ageAt(p, { born }, first)).toBe('23')
    expect(ageAt(p, { born }, second)).toBe('24')
    expect(ageAt(p, { born }, null)).toBe('24')
    expect(ageAt(p, { born: { year: 388 } }, second)).toBe('about 24')
    expect(ageAt(p, { born: { year: 388, month: 'gone', day: 9 } }, second)).toBe('about 24')
    expect(ageAt(p, { born: { year: 420 } }, second)).toBe('not born yet')
    expect(ageAt(p, {}, second)).toBeNull()
    expect(ageAt({ ...p, calendar: undefined }, { born }, second)).toBeNull()
  })
  it('go to the companion with the date, unless the card says its own', () => {
    const q = { ...p, codex: { ...p.codex, cx_mira: { ...p.codex.cx_mira, born: { year: 388, month: 'frost', day: 5 } } } }
    const codex = codexWithAges(q, second)
    expect(codex.find((e) => e.id === 'cx_mira')?.fields.Age).toBe('24')
    const { text } = buildContext({ codex, chapter: q.chapters[second], when: chapterDate(q, second), chapterText: 'Mira', selection: '' })
    expect(text).toContain('When it happens: Moonday 5 Frostfall 412 AC, dusk')
    expect(text).toContain('Age: 24')
    const own = { ...q, codex: { cx_mira: { ...q.codex.cx_mira, fields: { age: 'ancient' } } } }
    expect(codexWithAges(own, second)[0].fields).toEqual({ age: 'ancient' })
    expect(chapterLabel(q, second)).toContain('(Moonday 5 Frostfall 412 AC, day 1, dusk)')
    expect(chapterDate({ ...q, calendar: undefined }, second)).toBeUndefined()
  })
})

describe('in the book', () => {
  beforeEach(() => localStorage.clear())
  it('is shared by a series, each book with its own start, and its names are spelled right', async () => {
    const p = book()
    const project = { ...p, series: newSeries(p, 'The Cycle') }
    const { world, book: own } = splitSeries(project)
    expect(world.calendar).toEqual(p.calendar)
    expect(own).not.toHaveProperty('calendar')
    expect(own.dayOne).toEqual(p.dayOne)
    expect(joinSeries(world, own).calendar).toEqual(p.calendar)
    expect(newBookOf(project, 'Ashes').dayOne).toEqual(p.dayOne)
    await useProjectStore.getState().createProject(p, 'localStorage')
    expect(isExtraWord('Frostfall') && isExtraWord('moonday')).toBe(true)
  })
})
