// @vitest-environment happy-dom
import { readFile } from 'node:fs/promises'
import { Editor, type JSONContent } from '@tiptap/core'
import { strFromU8, unzipSync } from 'fflate'
import { PDFDocument } from 'pdf-lib'
import { beforeEach, describe, expect, it } from 'vitest'
import { usedImagesOnly } from '@/domain/images'
import { PAGE_BREAK, PICTURE, readPicture, type PictureInfo } from '@/domain/pictures'
import { splitSeries } from '@/domain/series'
import type { Project } from '@/domain/types'
import { insertPageBreak, insertPicture } from '@/features/editor/pictures'
import { manuscriptSchema } from '@/features/editor/schema'
import { blocksOf, buildManuscript, platesBefore, wordsOnly } from '@/features/export/manuscript'
import { READING_COPY } from '@/features/export/options'
import type { FontFiles } from '@/features/export/print/bookFonts'
import { dotsPerInch, setPrintBook } from '@/features/export/print/printBook'
import { PRINT_DEFAULTS, trimSize } from '@/features/export/print/printOptions'
import { toPrintPdf } from '@/features/export/print/printPdf'
import { toDocx } from '@/features/export/writers/docx'
import { toEpub } from '@/features/export/writers/epub'
import { toPdf } from '@/features/export/writers/pdf'
import { layoutParagraphs, LINE_HEIGHT, type LayoutParagraph, type Measure } from '@/features/export/writers/pdfLayout'
import { toMarkdown, toPlainText } from '@/features/export/writers/text'
import { chapterToMarkdown, markdownToChapter } from '@/features/markdownSync/markdown'
import { createSampleProject } from '@/features/project/sampleProject'
import { useProjectStore } from '@/features/project/projectStore'
import { isTurned } from './addPicture'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { changePicture, chapterAt, chapterPage, draggedShare, gapsOn, insertMark, markAt, moveMark, pageOf, removeMark, stepSpot } from './layoutEdits'
import { showChapter, useLayoutStore } from './layoutStore'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const pic = (more: Partial<PictureInfo> = {}): PictureInfo => ({ image: 'pic_ab', name: 'map.png', size: 'text', share: 100, caption: '', alt: '', w: 1000, h: 500, ...more })
const picture = (more: Partial<PictureInfo> = {}): JSONContent => ({ type: PICTURE, attrs: { ...pic(more) } })
const p = (text: string): JSONContent => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const newPage: JSONContent = { type: PAGE_BREAK }

/** A book of chapters `a`, `b`… with these blocks. */
function bookOf(...chapters: JSONContent[][]): Project {
  const base = createSampleProject()
  const ids = chapters.map((_, i) => String.fromCharCode(97 + i))
  return {
    ...base, parts: undefined, bookDetails: undefined, images: { pic_ab: PNG }, chapterOrder: ids,
    chapters: Object.fromEntries(ids.map((id, i) => [id, { id, title: `Chapter ${id}`, synopsis: '', status: 'draft' as const, wordCount: 1, content: { type: 'doc', content: chapters[i] } }])),
  }
}
const kinds = (project: Project, id: string) => project.chapters[id].content.content!.map((b) => (b.type === 'paragraph' ? (b.content?.[0].text ?? '') : b.type))
const after = (project: Project, edit: { after: Record<string, JSONContent> } | null): Project => ({ ...project, chapters: { ...project.chapters, ...Object.fromEntries(Object.entries(edit!.after).map(([id, content]) => [id, { ...project.chapters[id], content }])) } }) as Project

const measure: Measure = (text, _style, size) => text.length * size * 0.5
const lh = 10 * LINE_HEIGHT
/** 20 characters wide and ten lines high. */
const page = { width: 120, height: lh * 10 + 20.1, margin: 10 }
const line = (text: string, block: number): LayoutParagraph => ({ runs: [{ text }], size: 10, align: 'left', lineSpacing: 1, source: { chapter: 'a', block } })
const shot = (block: number, more: Partial<PictureInfo> = {}): LayoutParagraph => ({ ...line('', block), runs: [], picture: pic(more) })
const turn = (block: number): LayoutParagraph => ({ ...line('', block), runs: [], newPage: true })
const lay = (...ps: LayoutParagraph[]) => layoutParagraphs(ps, page, measure)

describe('pictures on the page', () => {
  it('sets one between paragraphs, the text’s width or half of it, in proportion', () => {
    const { pictures, items } = lay(line('one', 0), shot(1), line('two', 2))
    expect(pictures[0]).toMatchObject({ page: 0, x: 10, width: 100, height: 50, full: false, source: { chapter: 'a', block: 1 } })
    expect(items[1].baseline).toBeGreaterThan(pictures[0].y + 50)
    const small = lay(shot(0, { share: 50 })).pictures[0]
    expect(small).toMatchObject({ width: 50, height: 25, x: 35, y: 10 })
  })

  it('is as wide as a dragged corner makes it, stopping at the quarters and at the widest it can be', () => {
    const [p] = lay(shot(0, { share: 40 })).pictures
    expect(p).toMatchObject({ width: 40, room: { text: 100, most: 100 } })
    expect(draggedShare(p, 11, 0)).toBe(62)
    expect(draggedShare(p, -11, 0)).toBe(18)
    expect(draggedShare(p, 0, 10)).toBe(60)
    expect(draggedShare(p, 5.4, 0)).toBe(50)
    expect([draggedShare(p, 90, 0), draggedShare(p, -90, 0)]).toEqual([100, 10])
    const [tall] = lay(shot(0, { w: 500, h: 1000 })).pictures
    expect(draggedShare(tall, 90, 0)).toBe(Math.round(tall.room.most))
  })

  it('reads the sizes there were first', () => {
    expect(readPicture({ size: 'small' })).toMatchObject({ size: 'text', share: 50 })
    expect(readPicture({ size: 'text' })).toMatchObject({ size: 'text', share: 100 })
    expect(readPicture({ size: 'text', share: 400 }).share).toBe(100)
  })

  it('makes a tall one fit the page', () => {
    const [tall] = lay(shot(0, { w: 100, h: 1000 })).pictures
    expect(tall.height).toBeCloseTo(page.height - 20)
    expect(tall.width).toBeCloseTo(tall.height / 10)
  })

  it('holds one with no room for the next page, and lets the text run on', () => {
    const { pictures, items, pageCount } = lay(...Array.from({ length: 7 }, (_, i) => line(`before ${i}`, i)), shot(7), ...Array.from({ length: 6 }, (_, i) => line(`after ${i}`, 8 + i)))
    expect(pictures[0]).toMatchObject({ page: 1, y: 10 })
    expect(items.filter((i) => i.page === 0).map((i) => i.text).slice(-3)).toEqual(['after 0', 'after 1', 'after 2'])
    expect(items.filter((i) => i.page === 1)[0]).toMatchObject({ text: 'after 3' })
    expect(items.filter((i) => i.page === 1)[0].baseline).toBeGreaterThan(60)
    expect(pageCount).toBe(2)
  })

  it('gives a full one a page of its own, between pages of running text', () => {
    const { pictures, items, pageCount } = lay(line('one', 0), shot(1, { size: 'page' }), line('two', 2), { ...line('next', 3), pageBreakBefore: true })
    expect(items.map((i) => [i.text, i.page])).toEqual([['one', 0], ['two', 0], ['next', 2]])
    expect(pictures[0]).toMatchObject({ page: 1, x: 0, y: 0, width: page.width, height: page.height, full: true })
    expect(pageCount).toBe(3)
  })

  it('ends the book on a full picture without a blank page after it', () => {
    expect(lay(line('one', 0), shot(1, { size: 'page' })).pageCount).toBe(2)
    expect(lay(shot(0, { size: 'page' })).pageCount).toBe(1)
  })

  it('never runs text off a page a waiting picture has filled', () => {
    const { items } = lay(...Array.from({ length: 9 }, (_, i) => line(`x ${i}`, i)), shot(9, { w: 100, h: 98 }), line('a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a a', 10), line('end', 11))
    for (const i of items) expect(i.baseline).toBeLessThan(page.height - 10)
  })

  it('starts a page where the writer says, once', () => {
    const { items, marks, pageCount } = lay(line('one', 0), turn(1), turn(2), line('two', 3), turn(4))
    expect(items.map((i) => i.page)).toEqual([0, 1])
    expect(marks.map((m) => m.page)).toEqual([1, 1, 1])
    expect(pageCount).toBe(2)
  })
})

describe('the chapters’ blocks', () => {
  const nodes = [p('one'), picture({ caption: 'The coast' }), newPage, p('two')]

  it('has pictures and new pages among them, and can leave them out', () => {
    expect(blocksOf(nodes).map((b) => b.kind)).toEqual(['paragraph', 'picture', 'pageBreak', 'paragraph'])
    expect(wordsOnly(buildManuscript(bookOf(nodes))).chapters[0].blocks.map((b) => b.kind)).toEqual(['paragraph', 'paragraph'])
    expect(platesBefore(blocksOf([picture({ size: 'page' }), picture(), p('x')]))).toBe(1)
  })

  it('go through the editor’s schema and back unchanged', () => {
    const editor = new Editor({ element: document.createElement('div'), extensions: manuscriptSchema, content: { type: 'doc', content: nodes } })
    expect(editor.getJSON().content).toEqual(nodes)
    const html = editor.getHTML()
    editor.commands.setContent(html)
    expect(editor.getJSON().content!.slice(0, 4)).toEqual(nodes)
    editor.destroy()
  })

  it('are put in after the paragraph the cursor is in', () => {
    const editor = new Editor({ element: document.createElement('div'), extensions: manuscriptSchema, content: { type: 'doc', content: [p('one'), p('two')] } })
    editor.commands.setTextSelection(2)
    insertPicture(editor, pic())
    expect(editor.getJSON().content!.map((b) => b.type)).toEqual(['paragraph', PICTURE, 'paragraph'])
    editor.commands.insertContent('X')
    expect(editor.getText()).toContain('Xtwo')
    editor.commands.setTextSelection(editor.state.doc.content.size - 1)
    insertPageBreak(editor)
    editor.commands.insertContent('Y')
    expect(editor.getText()).toMatch(/Y$/)
    expect(editor.getJSON().content!.slice(3, 5).map((b) => b.type)).toEqual([PAGE_BREAK, 'paragraph'])
    editor.destroy()
  })

  it('aren’t replaced by what’s typed', async () => {
    const editor = new Editor({ element: document.createElement('div'), extensions: manuscriptSchema, content: { type: 'doc', content: [picture(), p('two'), newPage] } })
    await new Promise((r) => setTimeout(r))
    expect(editor.state.selection.empty).toBe(true)
    const type = (at: number) => {
      editor.commands.setNodeSelection(at)
      const { from, to } = editor.state.selection
      editor.view.someProp('handleTextInput', (f) => f(editor.view, from, to, 'X', () => editor.state.tr))
    }
    type(0)
    type(1 + editor.state.doc.child(1).nodeSize)
    expect(editor.getJSON().content!.map((b) => b.content?.[0] && 'text' in b.content[0] ? b.content[0].text : b.type)).toEqual([PICTURE, 'Xtwo', PAGE_BREAK, 'X'])
    editor.destroy()
  })

  it('go to the Markdown folder and back, taking their own details along', () => {
    const content = { type: 'doc', content: [p('one'), picture({ caption: 'The coast', alt: 'A map [old]' }), newPage, p('two')] }
    const file = chapterToMarkdown({ id: 'a', title: 'A', status: 'draft', synopsis: '', content })
    expect(file).toContain('<!-- new page -->')
    expect(markdownToChapter(file, content).content).toEqual(content)
    const reworded = markdownToChapter(file.replace('A map', 'A chart'), content).content.content![1].attrs
    expect(reworded).toMatchObject({ alt: 'A chart [old]', caption: 'The coast' })
  })
})

describe('changing the layout', () => {
  const book = bookOf([p('one'), picture(), p('two'), { type: 'paragraph' }], [p('three')])

  it('adds, changes, moves and removes', () => {
    const added = insertMark(book, { chapter: 'a', block: 1 }, newPage)
    expect(kinds(after(book, added), 'a')).toEqual(['one', PAGE_BREAK, PICTURE, 'two', ''])
    expect(added.selected).toEqual({ chapter: 'a', block: 1 })
    expect(markAt(after(book, changePicture(book, { chapter: 'a', block: 1 }, { size: 'page' })), { chapter: 'a', block: 1 })?.attrs).toMatchObject({ size: 'page', name: 'map.png' })
    const later = moveMark(book, { chapter: 'a', block: 1 }, { chapter: 'a', block: 3 })
    expect(kinds(after(book, later), 'a')).toEqual(['one', 'two', PICTURE, ''])
    expect(later?.selected?.block).toBe(2)
    const across = after(book, moveMark(book, { chapter: 'a', block: 1 }, { chapter: 'b', block: 0 }))
    expect([kinds(across, 'a'), kinds(across, 'b')]).toEqual([['one', 'two', ''], [PICTURE, 'three']])
    expect(moveMark(book, { chapter: 'a', block: 1 }, { chapter: 'a', block: 2 })).toBeNull()
    expect(kinds(after(book, removeMark(book, { chapter: 'a', block: 1 })), 'a')).toEqual(['one', 'two', ''])
  })

  it('steps past a paragraph, and on into the next chapter', () => {
    expect(stepSpot(book, { chapter: 'a', block: 1 }, 1)).toEqual({ chapter: 'a', block: 3 })
    expect(stepSpot(book, { chapter: 'a', block: 1 }, -1)).toEqual({ chapter: 'a', block: 0 })
    const last = bookOf([p('one'), picture()], [p('two')])
    expect(stepSpot(last, { chapter: 'a', block: 1 }, 1)).toEqual({ chapter: 'b', block: 0 })
    expect(stepSpot(bookOf([picture()]), { chapter: 'a', block: 0 }, 1)).toBeNull()
    expect(stepSpot(bookOf([picture()]), { chapter: 'a', block: 0 }, -1)).toBeNull()
  })

  it('steps a full picture past every paragraph of a page, so it shows', () => {
    const many = bookOf([p('0'), p('1'), picture({ size: 'page' }), p('3'), p('4'), p('5')])
    const at = (page: number, block: number) => ({ page, top: block, bottom: block + 1, source: { chapter: 'a', block } })
    const laid = { blocks: [at(0, 0), at(0, 1), at(0, 3), at(1, 2), at(2, 4), at(2, 5)] }
    expect(stepSpot(many, { chapter: 'a', block: 2 }, 1, laid)).toEqual({ chapter: 'a', block: 5 })
  })

  it('finds the places between blocks, and none in the middle of a paragraph', () => {
    const at = (page: number, block: number, top: number) => ({ page, top, bottom: top + 10, source: { chapter: 'a', block } })
    const laid = { blocks: [at(0, -1, 0), at(0, 0, 20), at(0, 1, 30), at(1, 1, 0), at(1, 2, 10)], marks: [] }
    expect(gapsOn(laid, 0)).toEqual([{ y: 15, at: { chapter: 'a', block: 0 } }, { y: 30, at: { chapter: 'a', block: 1 } }])
    expect(gapsOn(laid, 1)).toEqual([{ y: 10, at: { chapter: 'a', block: 2 } }, { y: 20, at: { chapter: 'a', block: 3 } }])
    expect(pageOf(laid, { chapter: 'a', block: 2 })).toBe(1)
  })
})

describe('going to a chapter', () => {
  const at = (chapter: string, block: number, page: number) => ({ source: { chapter, block }, page, top: 0, bottom: 10 })
  // A map before a's title, b empty but for its title, and c, which isn't set yet.
  const book = { blocks: [at('a', 0, 2), at('a', -1, 3), at('a', 1, 3), at('a', 2, 5), at('b', -1, 6)], marks: [] } as unknown as Parameters<typeof chapterPage>[0]

  it('finds the page its title is on, and which chapter a page is in', () => {
    expect(['a', 'b', 'c'].map((id) => chapterPage(book, id))).toEqual([3, 6, null])
    expect([0, 3, 5, 6, 9].map((page) => chapterAt(book, ['a', 'b', 'c'], page))).toEqual([null, 'a', 'a', 'b', 'b'])
  })

  it('opens at the chapter being written, and stays in Layout when another is clicked', () => {
    const [first, second] = useProjectStore.getState().project.chapterOrder
    useWorkspaceStore.getState().openChapter(first)
    expect(useLayoutStore.getState().toward).toEqual({ chapter: first, keep: true })
    useWorkspaceStore.getState().showLayout()
    showChapter(second)
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'layout', activeChapterId: second })
    expect(useLayoutStore.getState().toward).toEqual({ chapter: second })
    useWorkspaceStore.getState().showOutline()
    showChapter(first)
    expect(useWorkspaceStore.getState()).toMatchObject({ view: 'write', activeChapterId: first })
  })
})

describe('undo, and keeping pictures', () => {
  beforeEach(() => {
    useProjectStore.setState({ project: bookOf([p('one'), p('two')]) })
    useLayoutStore.setState({ past: [], future: [], selected: null })
  })
  const live = () => useProjectStore.getState().project
  const put = (block: JSONContent) => {
    const edit = insertMark(live(), { chapter: 'a', block: 1 }, block)
    useLayoutStore.getState().edit('add', edit.after, edit.selected)
  }

  it('takes a change back and makes it again; typing in a field is one step', () => {
    put(picture())
    for (const caption of ['T', 'Th', 'The']) {
      const edit = changePicture(live(), { chapter: 'a', block: 1 }, { caption })
      useLayoutStore.getState().edit('caption', edit.after, edit.selected, 'caption')
    }
    const { step } = useLayoutStore.getState()
    expect(step('undo')).toBe(true)
    expect(markAt(live(), { chapter: 'a', block: 1 })?.attrs?.caption).toBe('')
    expect(step('undo')).toBe(true)
    expect(kinds(live(), 'a')).toEqual(['one', 'two'])
    expect(step('redo') && step('redo')).toBe(true)
    expect(markAt(live(), { chapter: 'a', block: 1 })?.attrs?.caption).toBe('The')
  })

  it('leaves writing done since alone', () => {
    put(newPage)
    useProjectStore.getState().updateChapter('a', { content: { type: 'doc', content: [p('rewritten')] } })
    expect(useLayoutStore.getState().step('undo')).toBe(false)
    expect(kinds(live(), 'a')).toEqual(['rewritten'])
  })

  it('keeps a picture through the project’s own undo, tidying up and a series', () => {
    useProjectStore.setState({ project: { ...live(), images: {} } })
    useProjectStore.getState().addNote('x')
    useProjectStore.getState().changeProse((x) => ({ ...x, images: { ...x.images, pic_ab: PNG } }))
    useProjectStore.getState().undo()
    expect(live().images).toEqual({ pic_ab: PNG })
    expect(usedImagesOnly({ ...live(), images: { pic_ab: PNG, img_cd: PNG } })).toEqual({ pic_ab: PNG })
    expect(splitSeries({ ...live(), series: { id: 's', title: 'S', books: [] } as unknown as Project['series'] }).book.images).toEqual({ pic_ab: PNG })
  })
})

describe('the finished files', () => {
  const book = bookOf([picture({ size: 'page', alt: 'The coast & the isles' }), p('one'), picture({ caption: 'Low tide', share: 65 }), newPage, p('two')])
  const m = buildManuscript(book)
  const onDisk: FontFiles = async (family, name) => readFile(`node_modules/@fontsource/${family}/files/${name}.woff`).then((b) => new Uint8Array(b), () => null)

  it('sets a printed book with a full picture before the title, bleed round it, and a word on soft ones', async () => {
    const set = await setPrintBook(m, PRINT_DEFAULTS, undefined, onDisk)
    expect(set.pictures[0]).toMatchObject({ full: true, width: set.width })
    expect(set.pictures[0].page).toBeLessThan(set.starts.find((s) => s.name === 'Chapter a')!.page)
    expect(set.bleed).toBe(9)
    expect(set.warnings.join()).toContain('May look soft in print')
    expect(dotsPerInch({ w: 1500, h: 750, width: 360, height: 180, full: false })).toBe(300)
    const pdf = await toPrintPdf(m, { ...PRINT_DEFAULTS, pictures: 'gray' }, undefined, onDisk, async (d) => d)
    const [first, second] = (await PDFDocument.load(pdf.data as Uint8Array)).getPages()
    const { width, height } = trimSize(PRINT_DEFAULTS.trim)
    expect(first.getSize()).toEqual({ width: width + 9, height: height + 18 })
    expect(first.getTrimBox()).toMatchObject({ x: 0, y: 9, width, height })
    expect(second.getTrimBox().x).toBe(9)
  })

  it('keeps a printed book without full pictures the size it was', async () => {
    const pdf = await toPrintPdf(buildManuscript(bookOf([p('one')])), PRINT_DEFAULTS, undefined, onDisk)
    expect((await PDFDocument.load(pdf.data as Uint8Array)).getPages()[0].getWidth()).toBe(trimSize(PRINT_DEFAULTS.trim).width)
  })

  it('puts pictures in an e-book, described, with a full one first', () => {
    const file = toEpub(m)
    const files = unzipSync(file.data as Uint8Array)
    const html = strFromU8(files['OEBPS/chapter-1.xhtml'])
    expect(html).toContain('<figure id="pic-1-0" class="picture picture-page"><img src="pic_ab.png" alt="The coast &amp; the isles"/></figure>')
    expect(html.indexOf('pic-1-0')).toBeLessThan(html.indexOf('<h1'))
    expect(html).toContain('style="width: 65%"/>')
    expect(html).toContain('<figcaption>Low tide</figcaption>')
    expect(html).toContain('<div class="new-page"></div>')
    expect(files['OEBPS/pic_ab.png']).toBeTruthy()
    expect(strFromU8(files['OEBPS/content.opf']).match(/href="pic_ab\.png" media-type="image\/png"/g)).toHaveLength(1)
    expect(file.warnings?.join()).toContain('No description')
  })

  it('leaves them out of Word and PDF unless asked', async () => {
    const plain = await toDocx(m)
    expect(Object.keys(unzipSync(plain.data as Uint8Array)).some((f) => f.startsWith('word/media/'))).toBe(false)
    expect(plain.warnings?.[0]).toContain('2 pictures')
    const full = await toDocx(m, { ...READING_COPY, pictures: true })
    const files = unzipSync(full.data as Uint8Array)
    expect(Object.keys(files).some((f) => /^word\/media\/.+\.png$/.test(f))).toBe(true)
    const xml = strFromU8(files['word/document.xml'])
    expect(xml.match(/<w:drawing>/g)).toHaveLength(2)
    expect(xml).toContain('Low tide')
    expect(xml).toContain('The coast &amp; the isles')
    expect(full.warnings).toBeUndefined()
    const pages = async (pictures: boolean) => (await PDFDocument.load((await toPdf(m, { ...READING_COPY, pictures })).data as Uint8Array)).getPageCount()
    expect([await pages(false), await pages(true)]).toEqual([2, 4])
  })

  it('says so where a file can’t hold them, or one has gone', async () => {
    expect(toMarkdown(m).warnings?.[0]).toContain('2 pictures aren’t in it')
    expect(toPlainText(m).data).not.toContain('* * *\n')
    expect(toEpub({ ...m, images: {} }).warnings?.[0]).toContain('map.png')
  })
})

describe('a photo stored on its side', () => {
  const jpeg = (turned: number) => new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, turned, 0, 0, 0, 0, 0, 0, 0xff, 0xda])
  it('is noticed', () => {
    expect([isTurned(jpeg(1)), isTurned(jpeg(6)), isTurned(new Uint8Array([0x89, 0x50, 0, 0, 0]))]).toEqual([false, true, false])
  })
})
