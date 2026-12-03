import { describe, expect, it } from 'vitest'
import type { JSONContent } from '@tiptap/react'
import type { Chapter, CodexEntry, Project } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { castByChapter, chapterLengths, presenceStep } from './pacing'

const p = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const hr: JSONContent = { type: 'horizontalRule', attrs: { id: 'b1' } }
const chapter = (id: string, wordCount: number, ...content: JSONContent[]): Chapter => ({
  id, title: `Ch ${id}`, synopsis: '', status: 'draft', wordCount, content: { type: 'doc', content },
})
const character = (id: string, name: string): CodexEntry => ({ id, kind: 'character', name, aliases: [], summary: '', fields: {} })
const project = (chapters: Chapter[], codex: CodexEntry[] = []): Project => ({
  formatVersion: 2, id: 'p', title: 'T', author: '',
  chapterOrder: chapters.map((c) => c.id),
  chapters: Object.fromEntries(chapters.map((c) => [c.id, c])),
  codex: Object.fromEntries(codex.map((e) => [e.id, e])), relationships: [], canvas: { positions: {} },
})

describe('chapterLengths', () => {
  it('gives each chapter its words, split by scene and scaled to the chapter count', () => {
    const pr = project([chapter('a', 30, p('one two three'), hr, p('four')), chapter('b', 10, p('x'))])
    const { chapters, average, longest } = chapterLengths(pr)
    expect(chapters.map((c) => [c.number, c.words])).toEqual([[1, 30], [2, 10]])
    expect(chapters[0].scenes).toEqual([22.5, 7.5])
    expect(chapters[1].scenes).toEqual([10])
    expect(average).toBe(20)
    expect(longest).toBe(30)
  })

  it('is empty for a book with no chapters', () => {
    expect(chapterLengths(project([]))).toEqual({ chapters: [], average: 0, longest: 0 })
  })
})

describe('castByChapter', () => {
  it('lists characters by how widespread they are, with their longest absence', () => {
    const pr = project(
      [chapter('a', 1, p('Mira and Voss.')), chapter('b', 1, p('Voss alone.')), chapter('c', 1, p('Nobody.')), chapter('d', 1, p('Mira, Mira.'))],
      [character('mira', 'Mira'), character('voss', 'Voss'), character('wren', 'Wren')],
    )
    const rows = castByChapter(pr, findAppearances(pr))
    expect(rows.map((r) => r.name)).toEqual(['Mira', 'Voss'])
    expect(rows[0]).toMatchObject({ counts: [1, 0, 0, 2], chapters: 2, longestAway: 2 })
    expect(rows[1]).toMatchObject({ counts: [1, 1, 0, 0], longestAway: 0 })
    expect(castByChapter(pr, findAppearances(pr), 1)).toHaveLength(1)
  })

  it('shades by steps of mentions', () => {
    expect([0, 1, 2, 3, 4, 6, 7, 40].map(presenceStep)).toEqual([0, 1, 2, 2, 3, 3, 4, 4])
  })
})
