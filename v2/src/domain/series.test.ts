import { describe, expect, it } from 'vitest'
import { changeAt, entryAt } from '@/features/codex/facts'
import { attachmentsOf } from './research'
import {
  bookStart,
  chapterLabel,
  codexScope,
  isWorldLink,
  joinSeries,
  moveBook,
  newBookOf,
  newSeries,
  seriesTitleProblem,
  splitSeries,
  storyOrder,
  syncBook,
} from './series'
import type { Chapter, Project } from './types'

const chapter = (id: string, title: string, image?: string): Chapter => ({ id, title, synopsis: '', status: 'draft', content: { type: 'doc' }, wordCount: 0, ...(image && { image }) })

/** Book one, alone: two chapters, two entries, links of both sorts, pictures of both sorts. */
const book: Project = {
  formatVersion: 2,
  id: 'b1',
  title: 'The Lantern Road',
  author: 'A. Writer',
  chapterOrder: ['c1', 'c2'],
  chapters: { c1: chapter('c1', 'Hollowmere', 'img_strip'), c2: chapter('c2', 'Ashfall') },
  codex: {
    mira: { id: 'mira', kind: 'character', name: 'Mira', aliases: [], summary: '', fields: { Rank: 'Courier' }, image: 'img_face', changes: [{ id: 'f1', field: 'Rank', chapterId: 'c2', value: 'Thief' }] },
    voss: { id: 'voss', kind: 'character', name: 'Voss', aliases: [], summary: '', fields: {} },
  },
  relationships: [
    { id: 'r1', from: 'mira', to: 'voss', label: 'rival' },
    { id: 'r2', from: 'c1', to: 'mira', label: '' },
  ],
  notes: { n1: { id: 'n1', text: 'Fix the ending' } },
  canvas: { positions: { mira: { x: 1, y: 2 } } },
  dictionary: ['Hollowmere'],
  research: [{ id: 'rs1', kind: 'image', text: '', image: 'img_research', attachedTo: ['c2'], added: '' }],
  regions: { r: { id: 'r', label: 'Map', color: 'plain', size: { w: 1, h: 1 }, map: 'img_map' } },
  images: { img_strip: 's', img_face: 'f', img_research: 'r', img_map: 'm' },
}

const inSeries = (): Project => ({ ...book, series: newSeries(book, '  The Lantern Cycle ') })

describe('a series', () => {
  it('starts with the book in it, its chapters listed', () => {
    const series = newSeries(book, '  The Lantern Cycle ')
    expect(series).toMatchObject({ title: 'The Lantern Cycle', books: [{ id: 'b1', title: 'The Lantern Road', chapters: [{ id: 'c1', title: 'Hollowmere' }, { id: 'c2', title: 'Ashfall' }] }] })
    expect(series.id).toMatch(/^ser_/)
    expect(seriesTitleProblem(' ')).toBe('Give the series a name.')
    expect(seriesTitleProblem('X')).toBeNull()
  })

  it('splits a book into the world and its own part, and joins them back as they were', () => {
    const project = inSeries()
    const { world, book: own } = splitSeries(project)
    expect(Object.keys(world.codex)).toEqual(['mira', 'voss'])
    expect(world.relationships.map((r) => r.id)).toEqual(['r1'])
    expect(world.images).toEqual({ img_face: 'f', img_research: 'r' })
    expect(world.dictionary).toEqual(['Hollowmere'])
    expect(world.research).toHaveLength(1)
    expect(own).not.toHaveProperty('codex')
    expect(own).not.toHaveProperty('research')
    expect(own).not.toHaveProperty('series')
    expect(own.relationships.map((r) => r.id)).toEqual(['r2'])
    expect(own.images).toEqual({ img_strip: 's', img_map: 'm' })
    expect(own.notes).toEqual(book.notes)
    const joined = joinSeries(world, own)
    expect({ ...joined, relationships: [...joined.relationships].sort((a, b) => a.id.localeCompare(b.id)) }).toEqual(project)
  })

  it('tells world links (entry to entry) from a book’s (to a chapter or note)', () => {
    expect(isWorldLink({ from: 'mira', to: 'voss' }, book.codex)).toBe(true)
    expect(isWorldLink({ from: 'c1', to: 'mira' }, book.codex)).toBe(false)
  })

  it('drops a book’s links to entries the series no longer has', () => {
    const { world, book: own } = splitSeries(inSeries())
    const { voss: _gone, ...codex } = world.codex
    const joined = joinSeries({ ...world, codex }, { ...own, relationships: [...own.relationships, { id: 'r3', from: 'n1', to: 'voss', label: '' }] })
    expect(joined.relationships.map((r) => r.id)).toEqual(['r2'])
  })

  it('leaves out world parts the series doesn’t have', () => {
    const { world, book: own } = splitSeries({ ...inSeries(), houseStyle: undefined, kinds: undefined })
    const joined = joinSeries(world, own)
    expect(joined).not.toHaveProperty('houseStyle')
    expect(joined).not.toHaveProperty('kinds')
  })

  it('makes a new book with the world and one empty chapter, listed last', () => {
    const next = newBookOf(inSeries(), ' Ashes ')
    expect(next.id).not.toBe('b1')
    expect(next).toMatchObject({ title: 'Ashes', author: 'A. Writer', codex: book.codex, dictionary: ['Hollowmere'], canvas: { positions: {} } })
    expect(next.chapterOrder).toHaveLength(1)
    expect(next.relationships.map((r) => r.id)).toEqual(['r1'])
    expect(next.images).toEqual({ img_face: 'f', img_research: 'r' })
    expect(next).not.toHaveProperty('notes')
    expect(next.series?.books.map((b) => b.title)).toEqual(['The Lantern Road', 'Ashes'])
  })

  it('keeps the list in step with the open book, and reorders it', () => {
    const series = inSeries().series!
    const renamed = syncBook(series, { ...book, title: 'Road', chapterOrder: ['c2'] })
    expect(renamed.books[0]).toMatchObject({ title: 'Road', chapters: [{ id: 'c2' }] })
    const two = syncBook(series, { id: 'b2', title: 'Two', chapterOrder: [], chapters: {} })
    expect(moveBook(two, 'b2', 0).books.map((b) => b.id)).toEqual(['b2', 'b1'])
    expect(moveBook(two, 'nope', 0)).toBe(two)
  })

  it('says how far deleting an entry reaches', () => {
    expect(codexScope(book)).toBe('the codex')
    expect(codexScope(inSeries())).toBe('the codex')
    expect(codexScope(newBookOf(inSeries(), 'Two'))).toBe('the codex every book of “The Lantern Cycle” shares')
  })
})

describe('the story across the books', () => {
  /** Book two open, book one listed before it. */
  const second = () => {
    const two = newBookOf(inSeries(), 'Ashes')
    return { ...two, chapterOrder: ['d1', 'd2'], chapters: { d1: chapter('d1', 'Embers'), d2: chapter('d2', '') } }
  }

  it('runs through the books in order', () => {
    const two = second()
    expect(storyOrder(two)).toEqual(['c1', 'c2', 'd1', 'd2'])
    expect(bookStart(two)).toBe(2)
    expect(storyOrder(book)).toEqual(['c1', 'c2'])
    expect(bookStart(book)).toBe(0)
  })

  it('names chapters in the other books', () => {
    const two = second()
    expect(chapterLabel(two, 'd1')).toBe('Ch 1: Embers')
    expect(chapterLabel(two, 'd2')).toBe('Ch 2')
    expect(chapterLabel(two, 'c2')).toBe('The Lantern Road, Ch 2: Ashfall')
    expect(chapterLabel(two, 'zz')).toBeNull()
  })

  it('carries facts changed in book one into book two', () => {
    const two = second()
    const mira = two.codex.mira
    // At the start of book two, Mira is already a thief (changed in book one, chapter two).
    expect(changeAt(mira, two, 'Rank', null)?.id).toBe('f1')
    expect(entryAt(mira, two, null).fields.Rank).toBe('Thief')
    expect(entryAt(mira, two, 'd2').fields.Rank).toBe('Thief')
    // Book one alone still starts as it did.
    expect(entryAt(mira, book, null).fields.Rank).toBe('Courier')
    expect(entryAt(mira, book, 'c2').fields.Rank).toBe('Thief')
  })

  it('keeps research attached to another book’s chapters', () => {
    const two = second()
    expect(attachmentsOf(two, { id: 'x', kind: 'quote', text: '', attachedTo: ['c2', 'gone', 'mira'], added: '' })).toEqual(['c2', 'mira'])
  })
})
