// @vitest-environment happy-dom
import { Editor, type JSONContent } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { manuscriptSchema } from '@/features/editor/schema'
import { collectComments } from '@/features/comments/comments'
import { findMatches } from '@/features/editor/find/findExtension'
import { laneAt, markAt, nameRanges, overviewMarks, thinMarks, type PlacedMark } from './overview'

const t = (text: string, marks?: JSONContent['marks']) => ({ type: 'text', text, ...(marks ? { marks } : {}) })
const p = (...content: JSONContent[]) => ({ type: 'paragraph', content })
const comment = (id: string, text: string, resolved = false) => ({ type: 'comment', attrs: { id, text, author: 'writer', created: '', resolved } })

let editor: Editor | null = null
const docOf = (...content: JSONContent[]) => (editor = new Editor({ extensions: manuscriptSchema, content: { type: 'doc', content } })).state.doc

afterEach(() => {
  editor?.destroy()
  editor = null
})

const mira = { id: 'e1', kind: 'character' as const, name: 'Mira', aliases: ['the thief'] }

describe('overview marks', () => {
  it('finds where a character is named, by name or alias', () => {
    const doc = docOf(p(t('Mira ran. The thief was the thief. Miracle.')))
    const text = (r: { from: number; to: number }) => doc.textBetween(r.from, r.to)
    expect(nameRanges(doc, mira).map(text)).toEqual(['Mira', 'The thief', 'the thief'])
  })

  it('gathers scene breaks, comments, search hits and names in document order', () => {
    const doc = docOf(
      p(t('Rain fell on Mira.')),
      { type: 'horizontalRule' },
      p(t('The road ', undefined), t('went east', [comment('c1', 'Which road?')]), t('. Rain again.')),
    )
    const matches = findMatches(doc, { query: 'rain', caseSensitive: false, wholeWord: false })
    const marks = overviewMarks(doc, { comments: collectComments(doc), matches, current: 1, entry: mira })
    expect(marks.map((m) => [m.kind, m.label])).toEqual([
      ['match', 'Search hit 1 of 2'],
      ['name', 'Mira'],
      ['scene', 'Scene 2 starts'],
      ['comment', 'Comment: Which road?'],
      ['current', 'Search hit 2 of 2'],
    ])
    for (let i = 1; i < marks.length; i++) expect(marks[i].from).toBeGreaterThanOrEqual(marks[i - 1].from)
  })

  it('shows only scene breaks when given nothing else', () => {
    const doc = docOf(p(t('One.')), { type: 'horizontalRule' }, p(t('Two.')), { type: 'horizontalRule' }, p(t('Three.')))
    expect(overviewMarks(doc).map((m) => m.label)).toEqual(['Scene 2 starts', 'Scene 3 starts'])
  })

  it('picks the mark in the lane that was clicked, else the nearest', () => {
    const at = (kind: PlacedMark['kind'], y: number): PlacedMark => ({ kind, y, from: y, to: y, label: kind })
    const marks = [at('name', 50), at('comment', 50), at('match', 52), at('scene', 120)]
    expect(markAt(marks, laneAt(8), 50, 5)?.kind).toBe('comment')
    expect(markAt(marks, laneAt(3), 50, 5)?.kind).toBe('name')
    expect(markAt(marks, laneAt(12), 49, 5)?.kind).toBe('match')
    expect(markAt(marks, laneAt(12), 118, 5)?.kind).toBe('scene')
    expect(markAt([at('name', 50)], laneAt(12), 51, 5)?.kind).toBe('name')
    expect(markAt(marks, laneAt(8), 80, 5)).toBeNull()
  })

  it('thins out marks of a kind that would overlap, keeping other kinds', () => {
    const at = (kind: PlacedMark['kind'], y: number): PlacedMark => ({ kind, y, from: y, to: y, label: '' })
    const kept = thinMarks([at('name', 10), at('name', 11), at('comment', 11), at('name', 12.5), at('name', 14)])
    expect(kept.map((m) => [m.kind, m.y])).toEqual([['name', 10], ['comment', 11], ['name', 14]])
  })
})
