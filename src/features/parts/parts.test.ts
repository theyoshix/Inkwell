import { describe, expect, it } from 'vitest'
import type { Chapter, Project } from '@/domain/types'
import { keepLive } from '@/features/project/history'
import { createProjectFromTemplate } from '@/features/project/templates'
import { addChapterTo, addPart, bookSections, movePart, nextPartTitle, partOf, placeBeside, placeInPart, removePart, renamePart, startPartAt, stepChapter } from './parts'

const chapter = (id: string, part?: string): Chapter => ({ id, title: id.toUpperCase(), synopsis: '', status: 'draft', wordCount: 0, content: { type: 'doc' }, ...(part && { part }) })
/** A book from its sections: `book({ '': 'a', p1: 'b c', p2: '' })`. */
function book(sections: Record<string, string>): Project {
  const chapters = Object.entries(sections).flatMap(([part, ids]) => ids.split(' ').filter(Boolean).map((id) => chapter(id, part || undefined)))
  const parts = Object.keys(sections).filter(Boolean).map((id) => ({ id, title: `Part ${id}` }))
  return {
    ...createProjectFromTemplate('blank', 'Book', ''),
    chapterOrder: chapters.map((c) => c.id),
    chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
    ...(parts.length && { parts }),
  }
}
/** The sections again, as written above. */
const shape = (p: Project | null) => p && Object.fromEntries(bookSections(p).map((s) => [s.part?.id ?? '', s.chapterIds.join(' ')]))

describe('a book’s sections', () => {
  it('is one section without parts', () => {
    expect(shape(book({ '': 'a b c' }))).toEqual({ '': 'a b c' })
  })

  it('has the chapters before the first part, then each part, empty ones too', () => {
    expect(bookSections(book({ '': 'a', p1: 'b c', p2: '' })).map((s) => [s.part?.id, s.chapterIds])).toEqual([[undefined, ['a']], ['p1', ['b', 'c']], ['p2', []]])
    expect(bookSections(book({ p1: 'a' }))).toHaveLength(1)
  })

  it('keeps parts in one stretch when chapters come without one, or out of order', () => {
    const p = book({ p1: 'a b', p2: 'c d' })
    p.chapters.b = chapter('b')
    p.chapters.d = chapter('d', 'p1')
    expect(shape(p)).toEqual({ p1: 'a b', p2: 'c d' })
    expect(partOf(p, 'd')?.id).toBe('p2')
    p.chapters.a = chapter('a', 'gone')
    expect(shape(p)).toEqual({ '': 'a b', p1: '', p2: 'c d' })
  })
})

describe('moving chapters', () => {
  const p = book({ '': 'a', p1: 'b c', p2: '', p3: 'd e' })

  it('drops one beside another, into its part', () => {
    expect(shape(placeBeside(p, 'e', 'c', 'after'))).toEqual({ '': 'a', p1: 'b c e', p2: '', p3: 'd' })
    expect(shape(placeBeside(p, 'a', 'd', 'before'))).toEqual({ p1: 'b c', p2: '', p3: 'a d e' })
    expect(shape(placeBeside(p, 'b', 'a', 'before'))).toEqual({ '': 'b a', p1: 'c', p2: '', p3: 'd e' })
    expect(placeBeside(p, 'b', 'b', 'after')).toBe(p)
    expect(placeBeside(p, 'nobody', 'b', 'after')).toBe(p)
  })

  it('drops one on a part’s heading, at its start', () => {
    expect(shape(placeInPart(p, 'a', 'p2'))).toEqual({ p1: 'b c', p2: 'a', p3: 'd e' })
    expect(shape(placeInPart(p, 'e', 'p3'))).toEqual({ '': 'a', p1: 'b c', p2: '', p3: 'e d' })
  })

  it('steps one through its part and over the edge into the next', () => {
    const steps = [stepChapter(p, 'b', 1)!]
    for (let i = 0; i < 3; i++) steps.push(stepChapter(steps.at(-1)!, 'b', 1)!)
    expect(steps.map(shape)).toEqual([
      { '': 'a', p1: 'c b', p2: '', p3: 'd e' },
      { '': 'a', p1: 'c', p2: 'b', p3: 'd e' },
      { '': 'a', p1: 'c', p2: '', p3: 'b d e' },
      { '': 'a', p1: 'c', p2: '', p3: 'd b e' },
    ])
    expect(shape(stepChapter(p, 'b', -1))).toEqual({ '': 'a b', p1: 'c', p2: '', p3: 'd e' })
    expect(stepChapter(p, 'a', -1)).toBeNull()
    expect(stepChapter(p, 'e', 1)).toBeNull()
  })

  it('adds one at the end of a part, or of the book', () => {
    expect(shape(addChapterTo(p, chapter('n'), 'p1'))).toEqual({ '': 'a', p1: 'b c n', p2: '', p3: 'd e' })
    expect(shape(addChapterTo(p, chapter('n')))).toEqual({ '': 'a', p1: 'b c', p2: '', p3: 'd e n' })
    expect(addChapterTo(book({ '': 'a' }), chapter('n')).chapters.n.part).toBeUndefined()
  })
})

describe('changing parts', () => {
  const part = { id: 'n', title: 'New' }

  it('adds one at the end, or starts one at a chapter', () => {
    const p = book({ '': 'a b c' })
    expect(shape(addPart(p, part))).toEqual({ '': 'a b c', n: '' })
    expect(shape(startPartAt(p, 'b', part))).toEqual({ '': 'a', n: 'b c' })
    expect(shape(startPartAt(book({ p1: 'a b', p2: 'c' }), 'b', part))).toEqual({ p1: 'a', n: 'b', p2: 'c' })
  })

  it('removes one and leaves its chapters where they are', () => {
    const p = book({ '': 'a', p1: 'b', p2: 'c d' })
    expect(shape(removePart(p, 'p2'))).toEqual({ '': 'a', p1: 'b c d' })
    const none = removePart(removePart(p, 'p2'), 'p1')
    expect(none.chapterOrder).toEqual(['a', 'b', 'c', 'd'])
    expect('parts' in none).toBe(false)
    expect(Object.values(none.chapters).some((c) => 'part' in c)).toBe(false)
  })

  it('moves one with its chapters, and renames it', () => {
    const p = book({ '': 'a', p1: 'b c', p2: 'd' })
    expect(movePart(p, 'p2', -1)?.chapterOrder).toEqual(['a', 'd', 'b', 'c'])
    expect(movePart(p, 'p1', -1)).toBeNull()
    expect(renamePart(p, 'p1', 'The Crossing').parts?.map((x) => x.title)).toEqual(['The Crossing', 'Part p2'])
    expect(renamePart(p, 'p1', 'Part p1')).toBe(p)
  })

  it('suggests the next name', () => {
    expect(nextPartTitle(undefined)).toBe('Part One')
    expect(nextPartTitle('Part One')).toBe('Part Two')
    expect(nextPartTitle('ACT III: The Fall')).toBe('ACT IV')
    expect(nextPartTitle('Book 9')).toBe('Book 10')
    expect(nextPartTitle('The Crossing')).toBe('New part')
  })

  it('keeps a chapter with writing in a part that’s there when undo goes back past it', () => {
    const before = book({ p1: 'a', p2: 'b' })
    const live = addChapterTo(before, { ...chapter('n'), wordCount: 5 }, 'p1')
    expect(shape(keepLive(before, live))).toEqual({ p1: 'a n', p2: 'b' })
    const parted = addChapterTo(addPart(before, part), { ...chapter('n'), wordCount: 5 }, 'n')
    expect(shape(keepLive(before, parted))).toEqual({ p1: 'a', p2: 'b n' })
  })
})
