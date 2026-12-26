// @vitest-environment happy-dom
import { Editor, type JSONContent } from '@tiptap/core'
import { afterEach, describe, expect, it } from 'vitest'
import { manuscriptSchema } from '@/features/editor/schema'
import { chapterRhythm, findRuns, placeBars, rhythmTip, sentenceLengths } from './rhythm'

const p = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
let editor: Editor | null = null
const docOf = (...content: JSONContent[]) => (editor = new Editor({ extensions: manuscriptSchema, content: { type: 'doc', content } })).state.doc
afterEach(() => {
  editor?.destroy()
  editor = null
})

describe('sentence lengths', () => {
  const parts = (text: string) => sentenceLengths(text).map((s) => [text.slice(s.from, s.to), s.words])

  it('counts the words of each sentence', () => {
    expect(parts('Rain fell. The well-worn road didn’t care!  Mr. Voss did.')).toEqual([
      ['Rain fell.', 2],
      ['The well-worn road didn’t care!', 5],
      ['Mr. Voss did.', 3],
    ])
  })

  it('keeps a line of dialogue and its tag together', () => {
    expect(parts('“Why?” she asked. “Go!” Mira said. “No.” The door shut.').map(([, n]) => n)).toEqual([3, 3, 1, 3])
    expect(parts('“Stop!” He turned. “Now!” Mira ran for the door and called back.').map(([, n]) => n)).toEqual([1, 2, 1, 8])
  })

  it('has nothing for text without words', () => {
    expect(parts('… — !')).toEqual([])
    expect(parts('')).toEqual([])
  })
})

describe('runs', () => {
  it('finds four or more in a row of about the same length', () => {
    expect(findRuns([10, 10, 11, 10])).toEqual([[0, 4]])
    expect(findRuns([10, 10, 11])).toEqual([])
    expect(findRuns([3, 25, 10, 11, 9, 11, 10, 24])).toEqual([[2, 7]])
  })

  it('allows more difference between longer sentences', () => {
    expect(findRuns([25, 21, 24, 22])).toEqual([[0, 4]])
    expect(findRuns([7, 7, 8, 9])).toEqual([[0, 4]])
    expect(findRuns([9, 5, 8, 6])).toEqual([])
  })

  it('carries a run across paragraphs but not over a scene break', () => {
    const doc = docOf(p('He ran to town. She ran to him.'), p('They ran to me. We all went home.'))
    expect(chapterRhythm(doc).map((s) => s.run?.count)).toEqual([4, 4, 4, 4])
    editor!.destroy()
    const split = docOf(p('He ran to town. She ran to him.'), { type: 'horizontalRule' }, p('They ran to me. We all went home.'))
    expect(chapterRhythm(split).every((s) => s.run === null)).toBe(true)
  })

  it('knows where each sentence is, past a line break', () => {
    const doc = docOf({ type: 'paragraph', content: [{ type: 'text', text: 'One day.' }, { type: 'hardBreak' }, { type: 'text', text: 'Rain fell again.' }] })
    expect(chapterRhythm(doc).map((s) => [doc.textBetween(s.from, s.to), s.words])).toEqual([['One day.', 2], ['Rain fell again.', 3]])
  })
})

describe('the bars', () => {
  it('say the length, and the run', () => {
    expect(rhythmTip({ words: 1, run: null })).toBe('1 word')
    expect(rhythmTip({ words: 10, run: { count: 5, min: 9, max: 11 } })).toBe('10 words. 5 sentences in a row between 9 and 11')
    expect(rhythmTip({ words: 4, run: { count: 4, min: 4, max: 4 } })).toBe('4 words. 4 sentences in a row of 4')
  })

  it('sit level with their lines, without touching or leaving the paragraph', () => {
    expect(placeBars([10, 10, 40], 60)).toEqual([10, 15, 40])
    expect(placeBars([10, 10, 10, 10, 10], 18)).toEqual([10, 12, 14, 16, 18])
    expect(placeBars([], 60)).toEqual([])
  })
})
