import { describe, expect, it } from 'vitest'
import type { Chapter, Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { addDays, byStatus, daysBetween, goalProgress, localDay, parseDay, recentDays, streak, wordsWritten } from './stats'
import { useStatsStore } from './statsStore'

const chapter = (id: string, wordCount: number, status: Chapter['status'] = 'draft'): Chapter =>
  ({ id, title: id, synopsis: '', status, wordCount, content: { type: 'doc', content: [] } })

const project = (chapters: Chapter[]): Project => ({
  formatVersion: 2,
  id: 'p',
  title: 'T',
  author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: {},
  relationships: [],
  canvas: { positions: {} },
})

describe('days', () => {
  it('formats, parses and steps local days, across months and leap days', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(parseDay('2026-02-30')).toBeNull()
    expect(parseDay('nope')).toBeNull()
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31) // crosses a DST change in many zones
  })

  it('lists recent days oldest first, filling gaps with zero', () => {
    expect(recentDays({ '2026-11-27': 300 }, '2026-11-28', 3)).toEqual([
      { day: '2026-11-26', words: 0 },
      { day: '2026-11-27', words: 300 },
      { day: '2026-11-28', words: 0 },
    ])
  })
})

describe('wordsWritten', () => {
  it('counts changes in existing chapters only', () => {
    const before = project([chapter('a', 100), chapter('b', 3000)])
    const after = project([chapter('a', 150), chapter('c', 0)]) // b deleted, c added
    expect(wordsWritten(before, after)).toBe(50)
  })
})

describe('streak', () => {
  const log = { '2026-11-25': 500, '2026-11-26': 1200, '2026-11-27': 1100 }
  it('counts back from yesterday when today is still empty', () => {
    expect(streak(log, '2026-11-28')).toBe(3)
  })
  it('includes today once there are words', () => {
    expect(streak({ ...log, '2026-11-28': 10 }, '2026-11-28')).toBe(4)
  })
  it('requires the daily goal when there is one', () => {
    expect(streak(log, '2026-11-28', 1000)).toBe(2)
  })
})

describe('goalProgress', () => {
  it('is null without a target', () => {
    expect(goalProgress({}, 100, '2026-11-28')).toBeNull()
  })
  it('works out the pace to the deadline, counting today', () => {
    expect(goalProgress({ projectWords: 10_000, deadline: '2026-12-07' }, 4000, '2026-11-28')).toEqual({
      fraction: 0.4, remaining: 6000, daysLeft: 10, pace: 600, overdue: false,
    })
  })
  it('flags a passed deadline', () => {
    expect(goalProgress({ projectWords: 10_000, deadline: '2026-11-01' }, 4000, '2026-11-28')?.overdue).toBe(true)
  })
})

describe('byStatus', () => {
  it('groups chapters and words', () => {
    expect(byStatus(project([chapter('a', 10), chapter('b', 20, 'done'), chapter('c', 5)]))).toEqual([
      { status: 'draft', chapters: 2, words: 15 },
      { status: 'revising', chapters: 0, words: 0 },
      { status: 'done', chapters: 1, words: 20 },
    ])
  })
})

describe('tracking', () => {
  it('logs word count changes against today and the session', () => {
    const store = useProjectStore.getState()
    const id = useProjectStore.getState().project.chapterOrder[0]
    const start = useProjectStore.getState().project.chapters[id].wordCount
    const loggedBefore = useProjectStore.getState().project.writingLog?.[localDay()] ?? 0
    const sessionBefore = useStatsStore.getState().sessionWords

    store.updateChapter(id, { wordCount: start + 42 })
    store.updateChapter(id, { title: 'Renamed' }) // not writing

    expect(useProjectStore.getState().project.writingLog?.[localDay()]).toBe(loggedBefore + 42)
    expect(useStatsStore.getState().sessionWords).toBe(sessionBefore + 42)
  })
})
