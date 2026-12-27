import { readFile } from 'node:fs/promises'
import { PDFDocument, PDFName, PDFRawStream, type PDFDict, type PDFRef } from 'pdf-lib'
import { unzlibSync, strFromU8 } from 'fflate'
import { describe, expect, it } from 'vitest'
import type { Block, Manuscript } from '../manuscript'
import { layoutParagraphs, LINE_HEIGHT, type LayoutParagraph, type Measure } from '../writers/pdfLayout'
import { typeSetter, type FontFiles } from './bookFonts'
import { PLAIN_DESIGN } from '../design/bookDesign'
import { insideMargin, PRINT_DEFAULTS, readPrintOptions, TRIM_SIZES } from './printOptions'
import { toPrintPdf } from './printPdf'

const onDisk: FontFiles = async (family, name) => readFile(`node_modules/@fontsource/${family}/files/${name}.woff`).then((b) => new Uint8Array(b), () => null)

const measure: Measure = (text, _style, size) => text.length * size * 0.5
const lh = 10 * LINE_HEIGHT
/** 20 characters wide and five lines high, with a wide inside margin. */
const page = { width: 130, height: lh * 5 + 20.1, margin: 10, book: { top: 10, bottom: 10, inside: 20, outside: 10 } }
const para = (text: string, more: Partial<LayoutParagraph> = {}): LayoutParagraph => ({ runs: [{ text }], size: 10, align: 'left', lineSpacing: 1, ...more })
const lay = (...ps: LayoutParagraph[]) => layoutParagraphs(ps, page, measure)

describe('laying out a book', () => {
  it('puts the inside margin on the left of right-hand pages and the right of left-hand ones', () => {
    const { items } = lay(para('one'), para('two', { pageBreakBefore: true }), para('three', { pageBreakBefore: true }))
    expect(items.map((i) => i.x)).toEqual([20, 10, 20])
  })

  it('leaves a page blank to start on the right', () => {
    const { items, pageCount, openings } = lay(para('one'), para('two', { pageBreakBefore: true, onRight: true, opens: 'chapter' }))
    expect(items.map((i) => i.page)).toEqual([0, 2])
    expect(pageCount).toBe(3)
    expect([...openings]).toEqual([[2, 'chapter']])
  })

  it('stretches every line but the last, and not one that would fly apart', () => {
    const { items } = lay(para('aaaa bbbb cccc dddd eeee', { justify: true }), para('aaaaaa bbbbbbbbbbbbbbbbbbb', { justify: true }))
    expect(items[0]).toMatchObject({ text: 'aaaa bbbb cccc dddd', width: 100 })
    expect(items[0].spacing).toBeCloseTo(5 / 3)
    expect(items[1].spacing).toBeUndefined()
    expect(items[2]).toMatchObject({ text: 'aaaaaa', x: 20 })
  })

  it('keeps a word in two styles together, and breaks after a dash only in a book', () => {
    const mixed = { ...para(''), runs: [{ text: 'aaaa bbbb cccc dd ' }, { text: 'ee', italic: true }, { text: ', ff' }] }
    expect(lay(mixed).items.map((i) => i.text)).toEqual(['aaaa bbbb cccc dd', 'ee', ', ff'])
    const dashed = 'aaaa bbbb cccc—dddddddd'
    expect(lay(para(dashed, { justify: true })).items.map((i) => i.text)).toEqual(['aaaa bbbb cccc—', 'dddddddd'])
    expect(lay(para(dashed)).items.map((i) => i.text)).toEqual(['aaaa bbbb', 'cccc—dddddddd'])
  })

  it('leaves no line of a paragraph alone', () => {
    const line = 'x'.repeat(20)
    const pagesOf = (above: number, count: number) => {
      const p = para(Array(count).fill(line).join(' '), { keepLines: true })
      return lay(...Array.from({ length: above }, () => para('-')), p).items.slice(above).map((i) => i.page)
    }
    expect(pagesOf(4, 4)).toEqual([1, 1, 1, 1]) // not one at the foot
    expect(pagesOf(1, 5)).toEqual([0, 0, 0, 1, 1]) // not one at the top
    expect(pagesOf(3, 3)).toEqual([1, 1, 1])
    expect(pagesOf(3, 2)).toEqual([0, 0])
  })
})

describe('setting type', () => {
  it('kerns, joins ligatures, and widths add up', async () => {
    const type = await typeSetter('eb-garamond', [{ text: 'office To Voss', style: {} }], onDisk)
    const office = type.set('office', {})
    expect(office.map((g) => g.text).join('')).toBe('office')
    expect(office.length).toBeLessThan(6)
    expect(type.set('To', {})[0].after).toBeLessThan(0)
    expect(type.width('Vo', {})).toBeLessThan(type.width('V', {}) + type.width('o', {}))
    expect(type.missing.size).toBe(0)
  })

  it('finds other alphabets, holds odd spaces, and says what it lacks', async () => {
    const text = 'Łódź Мира Ωmega\u00a0a\u00adb 漢'
    const type = await typeSetter('eb-garamond', [{ text, style: { italic: true } }], onDisk)
    expect(new Set(type.set(text, { italic: true }).map((g) => g.face)).size).toBeGreaterThan(2)
    expect(type.set('a\u00adb', { italic: true })).toHaveLength(2)
    expect([...type.missing]).toEqual(['漢'])
  })
})

const words = (n: number) => Array.from({ length: n }, (_, i) => ['the', 'lantern', 'woke', 'and', 'Mira', 'waited'][i % 6]).join(' ') + '.'
const p = (text: string): Block => ({ kind: 'paragraph', inlines: [{ kind: 'text', text }] })
const book = (chapters: number, paragraphs: number): Manuscript => ({
  title: 'The Ember Lantern', author: 'A. Writer', includeTitles: true, wordCount: 1000, notes: 'foot',
  chapters: Array.from({ length: chapters }, (_, i) => ({ title: `Chapter ${i + 1}`, blocks: Array.from({ length: paragraphs }, () => p(words(120))), notes: [] })),
})
const streamText = (doc: PDFDocument, ref: PDFRef) => strFromU8(unzlibSync((doc.context.lookup(ref) as PDFRawStream).contents), true)

describe('the print PDF', () => {
  it('is the size of the book, an even number of pages, with every font inside', async () => {
    const file = await toPrintPdf(book(3, 12), PRINT_DEFAULTS, PLAIN_DESIGN, onDisk)
    const doc = await PDFDocument.load(file.data as Uint8Array)
    expect(doc.getPageCount() % 2).toBe(0)
    expect(doc.getPage(0).getSize()).toEqual({ width: 396, height: 612 })
    expect(file.summary).toContain(`${doc.getPageCount()} pages`)
    const fonts = doc.context.enumerateIndirectObjects().flatMap(([, o]) => (('get' in o && (o as PDFDict).get(PDFName.of('Type')) === PDFName.of('Font') ? [o as PDFDict] : [])))
    expect(fonts.length).toBeGreaterThan(1)
    for (const f of fonts.filter((x) => x.get(PDFName.of('Subtype')) === PDFName.of('CIDFontType2'))) expect(f.lookup(PDFName.of('FontDescriptor')) && (f.lookup(PDFName.of('FontDescriptor')) as PDFDict).has(PDFName.of('FontFile2'))).toBe(true)
    expect(fonts.some((f) => f.get(PDFName.of('Subtype')) === PDFName.of('Type1'))).toBe(false)
    const map = fonts.map((f) => f.get(PDFName.of('ToUnicode'))).find(Boolean) as PDFRef
    expect(streamText(doc, map)).toContain('beginbfchar')
  })

  it('widens the inside margin as the book thickens, and says when it is too short', async () => {
    expect((await toPrintPdf(book(1, 1), PRINT_DEFAULTS, PLAIN_DESIGN, onDisk)).warnings?.join()).toContain('24 pages')
    const thick = await toPrintPdf(book(20, 90), PRINT_DEFAULTS, PLAIN_DESIGN, onDisk)
    expect(thick.summary).toMatch(/0\.(75|875) in|1 in/)
    expect(thick.warnings).toBeUndefined()
  }, 30_000)
})

it('keeps to what Amazon allows, whatever the size', () => {
  expect([24, 150, 151, 300, 301, 500, 501, 700, 701, 828].map((n) => insideMargin(n) / 72 - 0.25)).toEqual([0.375, 0.375, 0.5, 0.5, 0.625, 0.625, 0.75, 0.75, 0.875, 0.875])
  expect(TRIM_SIZES.every((t) => t.width >= 360 && t.height > t.width)).toBe(true)
})

it('reads settings back, taking the usual for anything unknown', () => {
  expect(readPrintOptions({ trim: '6x9', size: 7, justify: false, font: 'comic' })).toEqual({ ...PRINT_DEFAULTS, trim: '6x9', justify: false })
  expect(readPrintOptions(null)).toEqual(PRINT_DEFAULTS)
})
