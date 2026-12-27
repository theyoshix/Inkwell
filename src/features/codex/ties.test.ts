import { describe, expect, it } from 'vitest'
import type { Chapter, CodexEntry, Project, Relationship } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { inOrder, meetingIn, movedTo, pairChapters, sortTies, tieFits, tiesOf, tieSummary } from './ties'

const chapter = (id: string, ...paragraphs: string[]): Chapter => ({
  id, title: id, synopsis: '', status: 'draft', wordCount: 0,
  content: { type: 'doc', content: paragraphs.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })) },
})
const entry = (id: string, name: string, aliases: string[] = []): CodexEntry => ({ id, kind: 'character', name, aliases, summary: '', fields: {} })
const link = (id: string, from: string, to: string, label = '', kind?: string): Relationship => ({ id, from, to, label, ...(kind && { kind }) }) as Relationship
const mira = entry('m', 'Mira', ['the thief'])
const voss = entry('v', 'Voss')
const tam = entry('t', 'Tam')
const project = {
  chapterOrder: ['c1', 'c2', 'c3', 'c4'],
  chapters: {
    c1: chapter('c1', 'Mira ran.', 'Rain fell. “Mira,” said Voss. She stopped.'),
    c2: chapter('c2', 'Voss waited.'),
    c3: chapter('c3', 'Mira slept.', 'Voss did not.'),
    c4: chapter('c4', 'Rain.'),
  },
  codex: { m: mira, v: voss, t: tam },
  relationships: [link('r1', 'm', 't', '', 'family'), link('r2', 'm', 'v', 'sisters'), link('r3', 'v', 'm', 'rivals'), link('r4', 'v', 't', 'owes')],
} as unknown as Project

describe('ties', () => {
  it('gathers links by who they are with, whichever way round they were drawn', () => {
    expect(tiesOf(project, 'm').map((t) => [t.otherId, t.links.map((r) => r.id)])).toEqual([['t', ['r1']], ['v', ['r2', 'r3']]])
    expect(tiesOf(project, 'nobody')).toEqual([])
  })
  it('keeps your own order, with new ones after it and people gone ignored', () => {
    const ties = ['a', 'b', 'c', 'd'].map((otherId) => ({ otherId, links: [] }))
    expect(inOrder(ties, ['c', 'gone', 'a']).map((t) => t.otherId)).toEqual(['c', 'a', 'b', 'd'])
    expect(inOrder(ties)).toEqual(ties)
    expect([movedTo([1, 2, 3], 0, 2), movedTo([1, 2, 3], 2, 0)]).toEqual([[2, 3, 1], [3, 1, 2]])
  })

  it('sums one up as its top link and how many more', () => {
    const [withTam, withVoss] = tiesOf(project, 'm')
    expect(tieSummary(project, withVoss)).toBe('sisters +1')
    expect(tieSummary(project, withTam)).toBe('Family')
    expect(tieSummary(project, { otherId: 'x', links: [link('a', 'm', 'x')] })).toBe('')
    expect(tieSummary(project, { otherId: 'x', links: [link('a', 'm', 'x'), link('b', 'm', 'x', 'rivals')] })).toBe('rivals +1')
  })

  it('is found by name or by what any of its links says', () => {
    const withVoss = tiesOf(project, 'm')[1]
    expect(tieFits(project, withVoss, 'Voss', 'vo')).toBe(true)
    expect(tieFits(project, withVoss, 'Voss', 'RIVAL')).toBe(true)
    expect(tieFits(project, withVoss, 'Voss', 'family')).toBe(false)
    expect(tieFits(project, { ...withVoss, links: [{ ...withVoss.links[0], note: 'The fire.' }] }, 'Voss', 'fire')).toBe(true)
  })

  it('sorts by chapters together, or under each kind with plain ones last', () => {
    const ties = tiesOf(project, 'm')
    const ids = (sort: 'order' | 'together' | 'kind') => sortTies(project, ties, sort, (id) => (id === 'v' ? 2 : 0)).map((g) => g.ties.map((t) => t.otherId))
    expect(ids('order')).toEqual([['t', 'v']])
    expect(ids('together')).toEqual([['v', 't']])
    expect(ids('kind')).toEqual([['t'], ['v']])
    expect(sortTies(project, ties, 'kind', () => 0)[0].kind?.label).toBe('Family')
    const both = { otherId: 'v', links: [link('a', 'm', 'v', 'sisters'), link('b', 'm', 'v', 'rivals', 'rival')] }
    expect(sortTies(project, [both], 'kind', () => 0)[0].kind?.label).toBe('Rival')
  })
})

describe('where two entries meet', () => {
  it('knows which chapters have both, one or neither', () => {
    expect(pairChapters(project, findAppearances(project), 'm', 'v').map((c) => c.who)).toEqual(['both', 'second', 'both', 'neither'])
  })

  it('finds the sentences that name them both, and which mention to open at', () => {
    expect(meetingIn(project.chapters.c1, mira, voss)).toEqual({ line: '“Mira,” said Voss.', name: 'Voss', nth: 0 })
    const later = chapter('c', 'Voss and Voss.', 'The thief saw Voss.')
    expect(meetingIn(later, mira, voss)).toEqual({ line: 'The thief saw Voss.', name: 'Voss', nth: 2 })
  })

  it('has nothing to show when they are never in the same paragraph', () => {
    expect(meetingIn(project.chapters.c3, mira, voss)).toBeNull()
    expect(meetingIn(project.chapters.c1, mira, entry('x', ''))).toBeNull()
  })

  it('cuts a long passage around the two of them', () => {
    const long = `Mira ${'walked and '.repeat(60)}met Voss there, ${'at last and '.repeat(40)}done.`
    const { line } = meetingIn(chapter('c', `${'So it went and '.repeat(20)}Mira met Voss ${'and so on '.repeat(40)}.`), mira, voss)!
    expect(line).toMatch(/^….*Mira met Voss.*…$/)
    expect(line.length).toBeLessThan(200)
    expect(meetingIn(chapter('c', long), mira, voss)!.line).toContain('met Voss')
  })
})
