import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import type { Manuscript } from './manuscript'
import { READING_COPY, STANDARD_MANUSCRIPT } from './options'
import { toPdf } from './writers/pdf'
import { layoutParagraphs, LINE_HEIGHT, manuscriptLook, manuscriptParagraphs, type LayoutParagraph, type Measure } from './writers/pdfLayout'

/** Every character is half the font size wide; bold adds 10%. */
const measure: Measure = (text, style, size) => text.length * size * 0.5 * (style.bold ? 1.1 : 1)
/** A page with room for exactly 20 characters at 10 pt and 5 lines at 10 pt × 1.15... and a bit. */
const page = { width: 100 + 20, height: 20 + 60, margin: 10 }
const para = (text: string, more: Partial<LayoutParagraph> = {}): LayoutParagraph =>
  ({ runs: [{ text }], size: 10, align: 'left', lineSpacing: 1, ...more })
const lines = (items: ReturnType<typeof layoutParagraphs>['items']) => {
  const byLine = new Map<string, string>()
  for (const i of items) byLine.set(`${i.page}:${i.baseline}`, (byLine.get(`${i.page}:${i.baseline}`) ?? '') + i.text)
  return [...byLine.values()]
}

describe('layoutParagraphs', () => {
  it('wraps at word boundaries and indents the first line', () => {
    const { items } = layoutParagraphs([para('one two three four five six', { firstIndent: 10 })], page, measure)
    expect(lines(items)).toEqual(['one two three four', 'five six'])
    expect(items[0].x).toBe(20)
    expect(items[1].x).toBe(10)
  })

  it('breaks a word longer than a line', () => {
    const { items } = layoutParagraphs([para('x'.repeat(25))], page, measure)
    expect(lines(items)).toEqual(['x'.repeat(20), 'x'.repeat(5)])
  })

  it('keeps styles as separate pieces and honours forced breaks', () => {
    const p: LayoutParagraph = { ...para(''), runs: [{ text: 'plain ' }, { text: 'bold', bold: true }, { text: '\n' }, { text: 'next' }] }
    const { items } = layoutParagraphs([p], page, measure)
    expect(items.map((i) => [i.text, !!i.bold])).toEqual([['plain ', false], ['bold', true], ['next', false]])
  })

  it('centers and right-aligns', () => {
    const { items } = layoutParagraphs([para('abcd', { align: 'center' }), para('abcd', { align: 'right' })], page, measure)
    expect(items[0].x).toBe(10 + (100 - 20) / 2)
    expect(items[1].x).toBe(10 + 100 - 20)
  })

  it('moves to a new page when full, and on page breaks', () => {
    const lh = 10 * LINE_HEIGHT
    const perPage = Math.floor(60 / lh)
    const many = Array.from({ length: perPage + 1 }, (_, i) => para(`line ${i}`))
    const { items, pageCount } = layoutParagraphs([...many, para('fresh', { pageBreakBefore: true })], page, measure)
    expect(pageCount).toBe(3)
    expect(items[perPage].page).toBe(1)
    expect(items.at(-1)).toMatchObject({ text: 'fresh', page: 2, baseline: 10 + 10 })
  })

  it('draws list markers in the indent', () => {
    const { items } = layoutParagraphs([para('item', { leftIndent: 30, marker: '•' })], page, measure)
    expect(items[0]).toMatchObject({ text: '•', x: 40 - 5 - 6 })
    expect(items[1]).toMatchObject({ text: 'item', x: 40 })
  })
})

const manuscript: Manuscript = {
  title: 'Salt & Iron',
  author: 'A. Writer',
  includeTitles: true,
  wordCount: 7,
  notes: 'foot',
  chapters: [
    { title: 'Arrival', blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'The ' }, { kind: 'text', text: 'tide', italic: true }, { kind: 'text', text: ' was out.' }] }, { kind: 'sceneBreak' }], notes: [] },
    { title: 'Storm', blocks: [{ kind: 'list', ordered: true, items: [[{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Rain' }] }]] }], notes: [] },
  ],
}

describe('manuscriptParagraphs', () => {
  it('starts with a title page and puts chapters on new pages a third down', () => {
    const ps = manuscriptParagraphs(manuscript, manuscriptLook(STANDARD_MANUSCRIPT))
    expect(ps[0].runs[0].text).toBe('about 100 words')
    expect(ps[1]).toMatchObject({ align: 'center', size: 24 })
    const chapter = ps.find((p) => p.runs[0]?.text === 'Arrival')!
    expect(chapter).toMatchObject({ pageBreakBefore: true, minTop: 216 })
    expect(ps.find((p) => p.runs[0]?.text === 'The ')).toMatchObject({ lineSpacing: 2, firstIndent: 36 })
    expect(ps.find((p) => p.marker)).toMatchObject({ marker: '1.', leftIndent: 36 })
  })

  it('separates chapters with * * * when titles are off', () => {
    const ps = manuscriptParagraphs({ ...manuscript, includeTitles: false }, manuscriptLook(READING_COPY))
    expect(ps.filter((p) => p.runs[0]?.text === '* * *')).toHaveLength(2) // the scene break and the chapter break
    expect(ps.some((p) => p.runs[0]?.text === 'Arrival')).toBe(false)
  })
})

describe('toPdf', () => {
  it('writes a valid PDF with metadata and one page per chapter plus the title page', async () => {
    const file = await toPdf(manuscript, { ...STANDARD_MANUSCRIPT, pageSize: 'a4' })
    const bytes = file.data as Uint8Array
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(3)
    expect(doc.getTitle()).toBe('Salt & Iron')
    expect(doc.getAuthor()).toBe('A. Writer')
    expect(Math.round(doc.getPage(0).getWidth())).toBe(595)
    expect(file.warnings).toBeUndefined()
  })

  it('replaces characters the standard fonts lack, and says so', async () => {
    const odd: Manuscript = { ...manuscript, chapters: [{ title: 'Note', blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Curly “quotes”, an em dash — fine; 漢 is not.' }] }], notes: [] }] }
    const file = await toPdf(odd)
    expect(file.warnings?.[0]).toContain('漢')
    expect(file.warnings?.[0]).not.toContain('—')
  })
})

describe('footnotes in the PDF layout', () => {
  // Body area: y 10 to 70. A one-line note takes 11.5 + 2, and its rule 14.
  const marked = (text: string, noteText: string): LayoutParagraph => ({
    ...para(''),
    runs: [{ text }, { text: '1', sup: true, footnote: para(noteText) }],
  })

  it('sets a note at the foot of its page, under a rule, with a raised number', () => {
    const { items, rules, pageCount } = layoutParagraphs([marked('Rain', 'Heavy.')], page, measure)
    expect(pageCount).toBe(1)
    const sup = items.find((i) => i.sup)!
    expect(sup).toMatchObject({ text: '1', size: 6, baseline: 20 - 3.5, x: 10 + 20 })
    const noteItem = items.find((i) => i.text === 'Heavy.')!
    expect(noteItem.page).toBe(0)
    expect(noteItem.baseline).toBeCloseTo(70 - 27.5 + 14 + 10)
    expect(rules).toEqual([{ page: 0, x: 10, y: 70 - 27.5 + 7, width: 108 }])
  })

  it('moves a line to the next page when its note would not fit under it', () => {
    const { items, rules } = layoutParagraphs([para('a'), para('b'), marked('c', 'Heavy.')], page, measure)
    expect(items.find((i) => i.text === 'b')!.page).toBe(0)
    expect(items.find((i) => i.text === 'c')!.page).toBe(1)
    expect(items.find((i) => i.text === 'Heavy.')!.page).toBe(1)
    expect(rules.map((r) => r.page)).toEqual([1])
  })

  it('numbers footnotes through the book, endnotes per chapter', () => {
    const withNotes: Manuscript = {
      ...manuscript,
      chapters: [
        { title: 'Arrival', blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Tide' }, { kind: 'note', n: 1 }] }], notes: ['Low water.'] },
        { title: 'Storm', blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Rain' }, { kind: 'note', n: 1 }] }], notes: ['Heavy.'] },
      ],
    }
    const foot = manuscriptParagraphs(withNotes, manuscriptLook(READING_COPY)).flatMap((p) => p.runs).filter((r) => r.footnote)
    expect(foot.map((r) => [r.text, r.footnote!.runs.map((x) => x.text).join('')])).toEqual([['1', '1 Low water.'], ['2', '2 Heavy.']])
    const end = manuscriptParagraphs({ ...withNotes, notes: 'chapter' }, manuscriptLook(READING_COPY))
    expect(end.flatMap((p) => p.runs).filter((r) => r.sup).map((r) => r.text)).toEqual(['1', '1'])
    expect(end.filter((p) => p.marker === '1.').map((p) => p.runs[0].text)).toEqual(['Low water.', 'Heavy.'])
    const book = manuscriptParagraphs({ ...withNotes, notes: 'book' }, manuscriptLook(READING_COPY))
    expect(book.at(-1)!.runs[0].text).toBe('Heavy.')
    expect(book.find((p) => p.runs[0]?.text === 'Notes')).toMatchObject({ pageBreakBefore: true })
  })

  it('writes a PDF with footnotes', async () => {
    const m: Manuscript = { ...manuscript, chapters: [{ title: 'Arrival', blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Tide' }, { kind: 'note', n: 1 }] }], notes: ['Low “water”.'] }] }
    const file = await toPdf(m)
    expect((await PDFDocument.load(file.data as Uint8Array)).getPageCount()).toBe(2)
    expect(file.warnings).toBeUndefined()
  })
})
