import { describe, expect, it } from 'vitest'
import { collapseUnchanged, compareDocs, compareParagraphs, paragraphsOf } from './compare'

describe('compareParagraphs', () => {
  it('reports identical text as identical', () => {
    const c = compareParagraphs(['One.', 'Two.'], ['One.', 'Two.'])
    expect(c.identical).toBe(true)
    expect(c.addedWords + c.removedWords).toBe(0)
  })

  it('diffs an edited paragraph word by word', () => {
    const c = compareParagraphs(['The tide was out.'], ['The tide was far out.'])
    expect(c.paragraphs).toHaveLength(1)
    expect(c.paragraphs[0].kind).toBe('changed')
    expect(c.paragraphs[0].parts.filter((p) => p.kind === 'added').map((p) => p.text.trim())).toEqual(['far'])
    expect(c).toMatchObject({ addedWords: 1, removedWords: 0, identical: false })
  })

  it('shows a complete rewrite as replaced, not as an interleaved mix', () => {
    const c = compareParagraphs(['The Ember Lantern hummed against her ribs.'], ['A brand new paragraph.'])
    expect(c.paragraphs.map((p) => p.kind)).toEqual(['removed', 'added'])
    expect(c).toMatchObject({ addedWords: 4, removedWords: 7 })
  })

  it('keeps whole added and removed paragraphs apart from edits', () => {
    const c = compareParagraphs(['Keep.', 'Cut me.', 'End.'], ['Keep.', 'End.', 'Brand new ending.'])
    expect(c.paragraphs.map((p) => p.kind)).toEqual(['same', 'removed', 'same', 'added'])
    expect(c).toMatchObject({ addedWords: 3, removedWords: 2 })
  })
})

describe('paragraphsOf and compareDocs', () => {
  const doc = (...texts: string[]) => ({
    type: 'doc',
    content: texts.map((text) => (text ? { type: 'paragraph', content: [{ type: 'text', text }] } : { type: 'paragraph' })),
  })

  it('ignores empty paragraphs', () => {
    expect(paragraphsOf(doc('A.', '', 'B.'))).toEqual(['A.', 'B.'])
  })

  it('compares documents', () => {
    expect(compareDocs(doc('Old line.'), doc('New line.')).paragraphs[0].kind).toBe('changed')
  })
})

describe('collapseUnchanged', () => {
  it('keeps one paragraph of context around changes and counts the rest', () => {
    const same = (text: string) => ({ kind: 'same' as const, parts: [{ kind: 'same' as const, text }] })
    const rows = collapseUnchanged([same('1'), same('2'), same('3'), { kind: 'added', parts: [{ kind: 'added', text: 'x' }] }, same('4'), same('5'), same('6')])
    expect(rows).toEqual([
      { hidden: 2 },
      { paragraph: same('3') },
      { paragraph: { kind: 'added', parts: [{ kind: 'added', text: 'x' }] } },
      { paragraph: same('4') },
      { hidden: 2 },
    ])
  })
})
