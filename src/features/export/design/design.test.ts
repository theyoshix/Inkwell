// @vitest-environment happy-dom
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import { beforeEach, describe, expect, it } from 'vitest'
import { createProjectFromTemplate } from '@/features/project/templates'
import { buildManuscript, type Block, type Inline, type Manuscript } from '../manuscript'
import type { FontFiles } from '../print/bookFonts'
import { PRINT_DEFAULTS } from '../print/printOptions'
import { toPrintPdf } from '../print/printPdf'
import { toEpub } from '../writers/epub'
import { layoutParagraphs, LINE_HEIGHT, manuscriptParagraphs, type LayoutParagraph, type Look, type Measure } from '../writers/pdfLayout'
import { CHAPTER_STYLES, designOf, isCounted, loadBookDesign, numberOver, PLAIN_DESIGN, readBookDesign, roman, saveBookDesign, type BookDesign } from './bookDesign'
import { openingOf } from './opening'
import { drawnOrnament, ORNAMENTS } from './ornaments'

const text = (t: string, more: Partial<Extract<Inline, { kind: 'text' }>> = {}): Inline => ({ kind: 'text', text: t, ...more })
const p = (...inlines: Inline[]): Block => ({ kind: 'paragraph', inlines })
const LONG = 'Mira had carried the lantern for three days before it spoke, and by then she had stopped expecting it to be a lantern at all, only a weight, and a warmth, and a reason to keep walking.'
const book = (more: Partial<Manuscript> = {}): Manuscript => ({
  title: 'Ash', author: 'A. Writer', includeTitles: true, wordCount: 1, notes: 'foot',
  chapters: [{ title: 'Ashfall', number: 1, notes: [], blocks: [p(text(LONG)), { kind: 'sceneBreak' }, p(text('Later.'))] }, { title: 'Codex', notes: [], blocks: [p(text(LONG))], backMatter: true }], ...more,
})

describe('a book’s design', () => {
  beforeEach(() => localStorage.clear())

  it('is remembered, and read back with its style’s choices for anything unknown', () => {
    expect(loadBookDesign()).toEqual(PLAIN_DESIGN)
    const own = { ...designOf('classic'), ornament: 'moon' as const }
    saveBookDesign(own)
    expect(loadBookDesign()).toEqual(own)
    expect(readBookDesign({ style: 'classic', dropCaps: 'yes', ornament: 'skull' })).toEqual(designOf('classic'))
    expect(readBookDesign({ style: 'baroque', numbers: true })).toEqual({ ...PLAIN_DESIGN, numbers: true })
  })

  it('numbers chapters, but not those outside the count or with a number already', () => {
    expect([1, 4, 9, 14, 40, 99, 1994].map(roman)).toEqual(['I', 'IV', 'IX', 'XIV', 'XL', 'XCIX', 'MCMXCIV'])
    const over = (title: string, design = designOf('classic')) => numberOver({ title, number: 4 }, design)
    expect(over('Ashfall')).toBe('IV')
    expect(over('Ashfall', designOf('modern'))).toBe('4')
    expect(over('Ashfall', PLAIN_DESIGN)).toBeNull()
    for (const title of ['Chapter One', 'Chapter 4: Ash', 'Kapitel 4', '4', '4. Ash', 'IV', 'iv.']) expect(over(title), title).toBeNull()
    for (const title of ['Civil', 'Mix', '7 Days Later', 'Summer 1923', 'Chapters', 'Ivy']) expect(over(title), title).toBe('IV')
    expect(['Prologue', 'Epilogue: Ash', 'Interlude', 'Prologues', 'Ash'].map(isCounted)).toEqual([false, false, false, true, true])
  })

  it('counts through the whole book, whichever chapters go out', () => {
    const project = createProjectFromTemplate('sample', 'Ash', 'A. Writer')
    project.chapters[project.chapterOrder[0]].title = 'Prologue'
    expect(buildManuscript(project).chapters.map((c) => c.number)).toEqual([undefined, 1, 2])
    expect(buildManuscript(project, { chapterIds: [project.chapterOrder[2]] }).chapters[0].number).toBe(2)
  })

  it('has a drawing for every ornament but the asterisks', () => {
    for (const { id } of ORNAMENTS) expect(!!drawnOrnament(id)).toBe(id !== 'asterisks')
    expect(drawnOrnament('leaves')!.path).not.toMatch(/NaN|--/)
  })
})

describe('a chapter’s first paragraph', () => {
  const both = { dropCap: true, leadIn: true }

  it('gives up its first letter and words, up to the end of a clause', () => {
    expect(openingOf([text('Mira had carried the lantern.')], both)).toMatchObject({ cap: { mark: '', letter: 'M' }, lead: 'ira had carried the', rest: [{ text: ' lantern.' }] })
    expect(openingOf([text('“You’re late,” Voss said.')], both)).toMatchObject({ cap: { mark: '“', letter: 'Y' }, lead: 'ou’re late,”', rest: [{ text: ' Voss said.' }] })
    expect(openingOf([text('élan and more')], { dropCap: true, leadIn: false })).toMatchObject({ cap: { letter: 'É' }, lead: '' })
    expect(openingOf([text('A', { italic: true }), text(' lantern')], both)).toMatchObject({ cap: { letter: 'A', italic: true }, lead: '', rest: [{ text: ' lantern' }] })
  })

  it('is left as it is when it doesn’t begin with a word', () => {
    expect(openingOf([text('…and then')], both)).toBeNull()
    expect(openingOf([{ kind: 'note', n: 1 }, text('Then')], both)).toBeNull()
    expect(openingOf([], both)).toBeNull()
    expect(openingOf([text('Then')], { dropCap: false, leadIn: false })).toBeNull()
  })
})

describe('a design in print', () => {
  const measure: Measure = (t, _style, size) => t.length * size * 0.5
  const lh = 10 * LINE_HEIGHT
  const lay = (para: Partial<LayoutParagraph>) =>
    layoutParagraphs([{ runs: [], size: 10, align: 'left', lineSpacing: 1, ...para }], { width: 220, height: 400, margin: 10, capHeight: () => 0.7 }, measure)
  const words = (n: number) => [{ text: Array(n).fill('aaaa').join(' ') }]
  const cap = { mark: '“', letter: 'M', plain: {} }

  it('drops a letter from the top of the first line to the foot of the third', () => {
    const { items } = lay({ runs: words(40), dropCap: cap })
    const [mark, letter, ...rest] = items
    expect(letter.size * 0.7).toBeCloseTo(2 * lh + 7)
    expect(letter.baseline).toBeCloseTo(rest[2].baseline)
    expect(mark.x + mark.width).toBeCloseTo(letter.x)
    expect(rest[0].x).toBeGreaterThan(letter.x + letter.width)
    expect(rest.slice(0, 4).map((i) => i.x === 10)).toEqual([false, false, false, true])
    expect(Math.max(...rest.map((i) => i.x + i.width))).toBeLessThanOrEqual(210)
  })

  it('drops it less far, or not at all, beside a short paragraph, and clears a tail', () => {
    const two = lay({ runs: words(12), dropCap: cap }).items
    expect(two[1].size * 0.7).toBeCloseTo(lh + 7)
    expect(lay({ runs: [{ text: 'un.”' }], dropCap: { ...cap, letter: 'R' } }).items.map((i) => i.text)).toEqual(['“Run.”'])
    const q = lay({ runs: words(40), dropCap: { ...cap, mark: '', letter: 'Q' } }).items.slice(1)
    expect(q[3].x).toBeGreaterThan(q[2].x)
    expect(q[4].x).toBe(10)
  })

  const look = (design: BookDesign): Look => ({ pageHeight: 600, size: 11, spacing: 1, indent: 16, noteSize: 9, chapterTop: 150, book: { justify: true, chaptersOnRight: true, design } })

  it('sets the number, the title and the first words, but leaves back matter plain', () => {
    const all = manuscriptParagraphs(book(), look(designOf('classic')))
    const at = all.findIndex((x) => x.runs[0]?.text === 'I')
    expect(all[at]).toMatchObject({ opens: 'chapter', onRight: true })
    expect(all[at + 1].runs[0]).toMatchObject({ text: 'ASHFALL', track: 0.1 })
    expect(all[at + 1].pageBreakBefore).toBeUndefined()
    expect(all[at + 2]).toMatchObject({ firstIndent: 0, dropCap: { letter: 'M' } })
    expect(all[at + 2].runs[0]).toMatchObject({ text: 'IRA', scale: 0.8 })
    expect(all[at + 3]).toMatchObject({ runs: [], ornament: 'leaves' })
    expect(all.filter((x) => x.dropCap)).toHaveLength(1)
  })

  const onDisk: FontFiles = async (family, name) => readFile(`node_modules/@fontsource/${family}/files/${name}.woff`).then((b) => new Uint8Array(b), () => null)
  it('makes a book in every style', async () => {
    for (const { id } of CHAPTER_STYLES) {
      const file = await toPrintPdf(book(), PRINT_DEFAULTS, designOf(id), onDisk)
      expect(file.warnings?.join() ?? '', id).not.toContain('No font')
    }
  })
})

describe('a design in an e-book', () => {
  const open = (design?: BookDesign, more = {}) => {
    const files = unzipSync(toEpub(book(), { design, id: 'x', now: new Date(0), ...more }).data as Uint8Array)
    return { files, read: (name: string) => strFromU8(files[`OEBPS/${name}`]) }
  }

  it('leaves the plain one as it was', () => {
    const { read } = open()
    expect(read('chapter-1.xhtml')).toContain(`<h1>Ashfall</h1>\n<p>${LONG}</p>\n<hr class="scene-break"/>`)
    expect(read('style.css')).not.toContain('drop-cap')
    expect(read('content.opf')).not.toContain('svg')
  })

  it('marks up numbers, drop caps and ornaments, as pages that parse', () => {
    const { read } = open(designOf('classic'))
    const chapter = read('chapter-1.xhtml')
    expect(chapter).toContain('<p class="chapter-number">I</p>\n<h1>Ashfall</h1>')
    expect(chapter).toContain('<p><span class="drop-cap">M</span><span class="lead">ira had carried the</span> lantern')
    expect(chapter).toContain('<div class="scene-break" role="separator"><svg')
    expect(new DOMParser().parseFromString(chapter, 'application/xml').querySelector('parsererror')).toBeNull()
    expect(read('content.opf')).toContain('href="chapter-1.xhtml" media-type="application/xhtml+xml" properties="svg"')
    expect(read('chapter-2.xhtml')).not.toContain('drop-cap')
  })

  it('carries the titles’ font', () => {
    const { files, read } = open(designOf('storybook'), { displayFonts: [{ name: 'marcellus.woff', bytes: new Uint8Array([1, 2]), range: 'U+0000-00FF' }] })
    expect([...files['OEBPS/marcellus.woff']]).toEqual([1, 2])
    expect(read('content.opf')).toContain('href="marcellus.woff" media-type="application/font-woff"')
    expect(read('style.css')).toMatch(/@font-face \{ font-family: "Marcellus"; src: url\("marcellus.woff"\)/)
  })
})
