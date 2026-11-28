import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import type { Manuscript } from './manuscript'
import { READING_COPY, STANDARD_MANUSCRIPT } from './options'
import { toPdf } from './writers/pdf'
import { layoutParagraphs, LINE_HEIGHT, manuscriptParagraphs, type LayoutParagraph, type Measure } from './writers/pdfLayout'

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
  chapters: [
    { title: 'Arrival', blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'The ' }, { kind: 'text', text: 'tide', italic: true }, { kind: 'text', text: ' was out.' }] }, { kind: 'sceneBreak' }] },
    { title: 'Storm', blocks: [{ kind: 'list', ordered: true, items: [[{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Rain' }] }]] }] },
  ],
}

describe('manuscriptParagraphs', () => {
  it('starts with a title page and puts chapters on new pages a third down', () => {
    const ps = manuscriptParagraphs(manuscript, STANDARD_MANUSCRIPT)
    expect(ps[0].runs[0].text).toBe('about 100 words')
    expect(ps[1]).toMatchObject({ align: 'center', size: 24 })
    const chapter = ps.find((p) => p.runs[0]?.text === 'Arrival')!
    expect(chapter).toMatchObject({ pageBreakBefore: true, minTop: 216 })
    expect(ps.find((p) => p.runs[0]?.text === 'The ')).toMatchObject({ lineSpacing: 2, firstIndent: 36 })
    expect(ps.find((p) => p.marker)).toMatchObject({ marker: '1.', leftIndent: 36 })
  })

  it('separates chapters with * * * when titles are off', () => {
    const ps = manuscriptParagraphs({ ...manuscript, includeTitles: false }, READING_COPY)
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
    const odd: Manuscript = { ...manuscript, chapters: [{ title: 'Note', blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Curly “quotes”, an em dash — fine; 漢 is not.' }] }] }] }
    const file = await toPdf(odd)
    expect(file.warnings?.[0]).toContain('漢')
    expect(file.warnings?.[0]).not.toContain('—')
  })
})
