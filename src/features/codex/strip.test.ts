import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { around, barHeight, slotAt, slotSummary, START_SLOT, stripKey, stripOf, timesNamed } from './strip'

const chapter = (id: string, title: string, text: string): Chapter => ({
  id, title, synopsis: '', status: 'draft', wordCount: 0,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
})
const mira: CodexEntry = {
  id: 'mira', kind: 'character', name: 'Mira', aliases: [], summary: '', fields: { Status: 'well', Goal: 'home' },
  changes: [
    { id: 'f1', field: 'Status', chapterId: 'c3', value: 'hurt' },
    { id: 'f2', field: 'Goal', chapterId: 'c3', value: 'revenge' },
    { id: 'f3', field: 'Status', chapterId: 'gone', value: 'lost' },
  ],
}
const project: Project = {
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: ['c1', 'c2', 'missing', 'c3', 'c4', 'c5'],
  chapters: {
    c1: chapter('c1', 'The Road', 'Mira ran.'),
    c2: chapter('c2', 'Ashfall', 'Nobody came.'),
    c3: chapter('c3', '', 'Mira fell. Mira got up. Then Mira ran again.'),
    c4: chapter('c4', 'Marsh', 'Still nobody.'),
    c5: chapter('c5', 'Home', 'Mira came home.'),
  },
  codex: { mira },
  relationships: [], canvas: { positions: {} },
}
const strip = stripOf(mira, project, findAppearances(project))

describe('stripOf', () => {
  it('has every chapter in book order, with mentions and the details that change there', () => {
    expect(strip.map((c) => [c.chapterId, c.index, c.count])).toEqual([['c1', 0, 1], ['c2', 1, 0], ['c3', 3, 3], ['c4', 4, 0], ['c5', 5, 1]])
    expect(strip.map((c) => c.changes)).toEqual([[], [], ['Status', 'Goal'], [], []])
  })

  it('copes with an entry the mentions have not caught up with yet', () => {
    const fresh = { ...mira, id: 'new', changes: undefined }
    expect(stripOf(fresh, project, findAppearances(project)).every((c) => c.count === 0)).toBe(true)
  })
})

describe('barHeight', () => {
  it('is nothing when absent, always visible when named, and full at the most mentions', () => {
    expect(barHeight(0, 40)).toBe(0)
    expect(barHeight(1, 400)).toBeGreaterThan(0.17)
    expect(barHeight(40, 40)).toBe(1)
    expect(barHeight(20, 40)).toBeCloseTo(0.59)
  })

  it('does not fill the strip for a single mention', () => {
    expect(barHeight(1, 1)).toBeLessThan(0.35)
  })
})

describe('slotAt', () => {
  it('finds the slot under the pointer, and the end one past either end', () => {
    expect([0, 24, 26, 99].map((x) => slotAt(x, 100, 4))).toEqual([0, 0, 1, 3])
    expect(slotAt(-30, 100, 4)).toBe(0)
    expect(slotAt(400, 100, 4)).toBe(3)
    expect(slotAt(10, 0, 4)).toBe(0)
  })

  it('reaches every chapter of a very long book', () => {
    const seen = new Set(Array.from({ length: 290 * 4 }, (_, i) => slotAt(i / 4, 290, 300)))
    expect(seen.size).toBe(300)
  })
})

describe('around', () => {
  it('finds where they were last seen and where they come back', () => {
    const { before, after } = around(strip, 1)
    expect([before?.chapterId, after?.chapterId]).toEqual(['c1', 'c3'])
    expect(around(strip, 0)).toEqual({ before: undefined, after: strip[2] })
    expect(around(strip, 4).after).toBeUndefined()
    // From before the first chapter, everything is still to come.
    expect(around(strip, START_SLOT)).toEqual({ before: undefined, after: strip[0] })
  })
})

describe('stripKey', () => {
  it('moves a chapter at a time and stops at the ends', () => {
    expect(stripKey('ArrowRight', 0, strip, 0)).toBe(1)
    expect(stripKey('ArrowRight', 4, strip, 0)).toBe(4)
    expect(stripKey('ArrowLeft', 0, strip, 0)).toBe(0)
    expect(stripKey('ArrowLeft', 0, strip, START_SLOT)).toBe(START_SLOT)
    expect(stripKey('Home', 3, strip, START_SLOT)).toBe(START_SLOT)
    expect(stripKey('End', 0, strip, 0)).toBe(4)
  })

  it('jumps between the chapters that name them', () => {
    expect(stripKey('PageUp', 0, strip, 0)).toBe(2)
    expect(stripKey('PageUp', 4, strip, 0)).toBe(4)
    expect(stripKey('PageDown', 4, strip, 0)).toBe(2)
    expect(stripKey('PageDown', 0, strip, 0)).toBe(0)
  })

  it('leaves other keys alone', () => {
    expect(stripKey('a', 0, strip, 0)).toBeNull()
    expect(stripKey('Tab', 0, strip, 0)).toBeNull()
  })
})

describe('in words', () => {
  it('says how often', () => {
    expect([1, 2, 3].map(timesNamed)).toEqual(['once', 'twice', '3 times'])
  })

  it('names a slot with its chapter, mentions and changes', () => {
    expect(slotSummary(strip[1])).toBe('Ch 2: Ashfall · not in this one')
    expect(slotSummary(strip[2])).toBe('Ch 4 · 3 times · Status and Goal change')
    expect(slotSummary({ ...strip[0], changes: ['Status'] })).toBe('Ch 1: The Road · once · Status changes')
  })
})
