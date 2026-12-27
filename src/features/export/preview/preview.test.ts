import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import type { Manuscript } from '../manuscript'
import { CHAPTER_STYLES, PLAIN_DESIGN } from '../design/bookDesign'
import { typeSetter, type FontFiles } from '../print/bookFonts'
import { setPrintBook } from '../print/printBook'
import { PRINT_DEFAULTS } from '../print/printOptions'
import { toEpub } from '../writers/epub'
import { ebookDocument, readEbook, SCREENS } from './readEbook'
import { pagesShowing, samePlace, startedBy, turned } from './spreads'

const onDisk: FontFiles = async (family, name) => readFile(`node_modules/@fontsource/${family}/files/${name}.woff`).then((b) => new Uint8Array(b), () => null)

const book: Manuscript = {
  title: 'Salt & Ash', author: 'A. Writer', includeTitles: true, wordCount: 10, notes: 'foot',
  matter: { copyright: '© 2026', dedication: 'For M.', aboutAuthor: 'Writes.' },
  chapters: ['One <1>', 'Two'].map((title, i) => ({ title, ...(i && { startsPart: 'Part II' }), blocks: [{ kind: 'paragraph', inlines: [{ kind: 'text', text: 'Mira waited.', underline: true }] }], notes: [] })),
}

describe('turning pages', () => {
  it('has the first page alone on the right, then pages facing', () => {
    expect([0, 1, 2, 3].map((p) => pagesShowing(p, 4, true))).toEqual([[null, 0], [1, 2], [1, 2], [3, null]])
    expect(pagesShowing(2, 4, false)).toEqual([2])
  })

  it('goes a spread or a page at a time, and stops at the covers', () => {
    expect([0, 1, 2, 3].map((p) => turned(p, 4, true, 1))).toEqual([1, 3, 3, null])
    expect([0, 1, 2, 3].map((p) => turned(p, 4, true, -1))).toEqual([null, 0, 0, 1])
    expect([turned(0, 4, false, 1), turned(3, 4, false, 1), turned(0, 0, false, 1)]).toEqual([1, null, null])
  })

  it('knows what a page is in, and finds the place again when the pages change', () => {
    const from = { count: 20, starts: [{ page: 0 }, { page: 4 }, { page: 14 }] }
    const to = { count: 40, starts: [{ page: 0 }, { page: 8 }, { page: 28 }] }
    expect([0, 3, 4, 19].map((p) => startedBy(from.starts, p))).toEqual([0, 0, 1, 2])
    expect([0, 4, 9, 14, 19].map((p) => samePlace(p, from, to))).toEqual([0, 8, 18, 28, 38])
    expect(samePlace(0, { count: 0, starts: [] }, to)).toBe(0)
  })
})

describe('a print book’s pages', () => {
  it('says where everything starts, on a page that holds its text', async () => {
    const set = await setPrintBook(book, PRINT_DEFAULTS, PLAIN_DESIGN, onDisk)
    expect(set.starts.map((s) => s.name)).toEqual(['Title page', 'Copyright', 'Dedication', 'One <1>', 'Part II', 'Two', 'About the author'])
    expect(set.starts.map((s) => s.page)).toEqual([0, 1, 2, 4, 6, 8, 10])
    const onPage = (page: number) => set.text.filter((t) => t.page === page).map((t) => t.glyphs.map((g) => g.text).join(''))
    expect(onPage(8)).toEqual(expect.arrayContaining(['Two', 'Mira waited.', '9']))
    const [line] = set.lines.filter((l) => l.page === 8)
    expect(line.y).toBeGreaterThan(set.text.find((t) => t.page === 8 && t.glyphs.length > 5)!.baseline)
  })

  it('draws each glyph from its font: closed curves inside the font’s box, accents included', async () => {
    const text = 'Qo8 é…ŁЖΩ'
    const type = await typeSetter('eb-garamond', [{ text, style: {} }], onDisk)
    for (const { face: { font }, glyph, text: ch } of type.set(text, {})) {
      const path = font.outline(glyph)
      if (ch === ' ') {
        expect(path).toBe('')
        continue
      }
      expect(path).toMatch(/^M[^M]+ Z( M[^M]+ Z)*$/)
      const points = [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)])
      const [left, bottom, right, top] = font.box
      expect(points.every(([x, y]) => x >= left && x <= right && y >= bottom && y <= top), ch).toBe(true)
    }
    const curves = (ch: string) => type.set(ch, {})[0].face.font.outline(type.set(ch, {})[0].glyph).split('M').length - 1
    expect([curves('o'), curves('8'), curves('é')]).toEqual([2, 3, 3])
  })
})

describe('an e-book’s pages', () => {
  it('reads the file back in reading order, with its pictures and fonts inside', () => {
    const file = toEpub(book, {
      cover: { bytes: new Uint8Array([1, 2, 250]), mime: 'image/png' }, design: { ...PLAIN_DESIGN, style: CHAPTER_STYLES[CHAPTER_STYLES.length - 1].id },
      displayFonts: [{ name: 'face.woff', bytes: new Uint8Array([9]), range: 'U+0000-00FF' }],
    })
    const ebook = readEbook(file.data as Uint8Array)
    expect(ebook.names).toEqual(['Cover', 'Title page', 'Copyright', 'Dedication', 'One <1>', 'Part II', 'Two', 'About the author'])
    expect(ebook.body.match(/<section>/g)).toHaveLength(ebook.names.length)
    expect(ebook.body).toContain('src="data:image/png;base64,AQL6"')
    expect(ebook.css).toContain('url("data:font/woff;base64,CQ==")')
    expect(ebookDocument(ebook, SCREENS[0])).toContain('Mira waited.')
  })
})
