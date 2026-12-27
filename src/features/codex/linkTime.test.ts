import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { buildGraph } from '@/features/canvas/buildGraph'
import { characterNotes } from '@/features/rehearsal/rehearsal'
import { bibleChapters } from '@/features/export/codexBible'
import { linksTold, sinceWords, wordsSoFar } from './linkTime'
import { stagesOf } from '@/domain/linkSteps'

const entry = (id: string, name: string) => ({ id, kind: 'character' as const, name, aliases: [], summary: '', fields: {} })
const chapter = (id: string, title: string) => ({ id, title, synopsis: '', status: 'draft' as const, content: { type: 'doc', content: [] }, wordCount: 0 })
const book: Project = {
  formatVersion: 2, id: 'p', title: 'T', author: '', chapterOrder: ['c1', 'c2', 'c3'],
  chapters: { c1: chapter('c1', 'One'), c2: chapter('c2', 'Two'), c3: chapter('c3', 'Three') },
  codex: { mira: entry('mira', 'Mira'), voss: entry('voss', 'Voss') },
  relationships: [{ id: 'r', from: 'mira', to: 'voss', label: 'rivals', kind: 'rival', steps: [{ id: 's1', chapterId: 'c2', label: 'allies', kind: 'ally' }, { id: 's2', chapterId: 'c3', label: 'lovers', kind: 'romance' }] }],
  canvas: { positions: {} },
}
const rel = book.relationships[0]

describe('what a changing link says', () => {
  it('has what it was, never what it will be', () => {
    expect([null, 'c1', 'c2', 'c3'].map((c) => wordsSoFar(book, rel, c))).toEqual(['rivals', 'rivals', 'allies (before that: rivals)', 'lovers (before that: allies)'])
    expect(linksTold(book, 'c2')).toEqual([{ from: 'mira', to: 'voss', says: 'allies (before that: rivals)', note: undefined }])
    expect(characterNotes(book, 'mira', 'c2', 8000)).toContain('Voss (allies (before that: rivals))')
    expect(characterNotes(book, 'mira', 'c2', 8000)).not.toContain('lovers')
  })
  it('says since when', () => {
    expect(stagesOf(rel, book).map((s) => sinceWords(book, s))).toEqual(['from the start', 'from ch. 2', 'from ch. 3'])
  })
  it('is drawn on the canvas as it stands at a chapter, with what comes next', () => {
    const edge = (asOf?: string) => buildGraph(book, { asOf }).edges.find((e) => e.id === 'r')!
    expect([edge().label, edge().data]).toEqual(['rivals', { linkKind: 'rival', later: 'allies from ch. 2', free: true }])
    expect([edge('c3').label, edge('c3').data]).toEqual(['lovers', { linkKind: 'romance', free: true }])
  })
  it('is all in the writer’s bible, and only how it starts in an appendix', () => {
    const said = (facts: 'all' | 'start' | 'end') => JSON.stringify(bibleChapters(book, { facts })[0].blocks)
    expect(said('all')).toContain('Rival: rivals')
    expect(said('all')).toContain('Voss, from Ch 2: Two: ')
    expect(said('all')).toContain('Romance: lovers')
    expect(said('start')).not.toMatch(/allies|lovers/)
    expect(said('end')).toContain('Romance: lovers')
    expect(said('end')).not.toContain('rivals')
  })
})
