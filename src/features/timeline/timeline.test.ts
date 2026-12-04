import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { mentionCount } from '@/lib/text/mentions'
import { buildTimeline, dayLabel, parseStoryDay } from './timeline'

const chapter = (id: string, text: string, storyDay?: number, storyTime?: string): Chapter => ({
  id,
  title: id.toUpperCase(),
  synopsis: '',
  status: 'draft',
  wordCount: 0,
  storyDay,
  storyTime,
  content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
})
const entry = (id: string, name: string, kind: CodexEntry['kind'] = 'character', aliases: string[] = []): CodexEntry =>
  ({ id, kind, name, aliases, summary: '', fields: {} })

// Manuscript order a, b, c, d. Story order: b (day -10, a flashback told second), a (1), c (4), then d unplaced.
const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 'T',
  author: '',
  chapterOrder: ['a', 'b', 'c', 'd'],
  chapters: {
    a: chapter('a', 'Mira ran. Mira hid.', 1, 'Dawn'),
    b: chapter('b', 'Years ago, the captain was young.', -10),
    c: chapter('c', 'Voss found Mira at the marsh.', 4),
    d: chapter('d', 'Nobody here.'),
  },
  codex: {
    mira: entry('mira', 'Mira'),
    voss: entry('voss', 'Voss', 'character', ['the captain']),
    ghost: entry('ghost', 'Ghost'),
    marsh: entry('marsh', 'the marsh', 'location'),
  },
  relationships: [],
  canvas: { positions: {} },
}

describe('buildTimeline', () => {
  const t = buildTimeline(project)

  it('orders placed chapters by story day and keeps the rest apart', () => {
    expect(t.placed.map((c) => c.chapterId)).toEqual(['b', 'a', 'c'])
    expect(t.unplaced.map((c) => c.chapterId)).toEqual(['d'])
    expect(t.placed[1]).toMatchObject({ number: 1, storyDay: 1, storyTime: 'Dawn', gapBefore: 11 })
  })

  it('flags chapters told out of order', () => {
    expect(t.placed.find((c) => c.chapterId === 'b')?.flashback).toBe(true)
    expect(t.placed.find((c) => c.chapterId === 'c')?.flashback).toBe(false)
  })

  it('builds lanes from mentions, aliases included, most widespread first', () => {
    expect(t.lanes.map((l) => l.entryId)).toEqual(['mira', 'voss'])
    expect(t.lanes[0].mentions).toEqual({ a: 2, c: 1 })
    expect(t.lanes[1].mentions).toEqual({ b: 1, c: 1 })
    expect(t.unmentioned).toBe(1)
  })

  it('filters lanes by kind', () => {
    expect(buildTimeline(project, 'location').lanes.map((l) => l.entryId)).toEqual(['marsh'])
    expect(buildTimeline(project, 'all').lanes).toHaveLength(3)
  })
})

describe('story days', () => {
  it('parses what writers type', () => {
    expect(parseStoryDay('3')).toBe(3)
    expect(parseStoryDay('-40')).toBe(-40)
    expect(parseStoryDay('−2')).toBe(-2)
    expect(parseStoryDay('2,5')).toBe(2.5)
    expect(parseStoryDay('1,250')).toBe(1250)
    expect(parseStoryDay('')).toBeUndefined()
    expect(parseStoryDay('soon')).toBeUndefined()
  })

  it('labels days', () => {
    expect(dayLabel(3)).toBe('Day 3')
    expect(dayLabel(-40)).toBe('Day −40')
    expect(dayLabel(2.333)).toBe('Day 2.33')
  })
})

describe('mentionCount', () => {
  it('matches whole words, ignoring case', () => {
    expect(mentionCount(['Voss', 'the captain'], 'Captain Voss frowned. voss sighed. The Captain left.')).toBe(3)
    expect(mentionCount(['Voss'], 'Vossberg is a town.')).toBe(0)
  })
})
