import { strFromU8, strToU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { buildManuscript, hasNotes, notesBefore } from './manuscript'
import { approximateWords, headerText, imageMime, STANDARD_MANUSCRIPT } from './options'
import { toDocx } from './writers/docx'
import { toEpub } from './writers/epub'
import { toMarkdown, toPlainText } from './writers/text'

const t = (text: string, ...marks: string[]) => ({ type: 'text', text, ...(marks.length && { marks: marks.map((type) => ({ type })) }) })

const project: Project = {
  formatVersion: 2,
  id: 'p',
  title: 'Salt & Iron',
  author: 'A. Writer',
  chapterOrder: ['c1', 'c2', 'c3'],
  chapters: {
    c1: {
      id: 'c1', title: 'Arrival', synopsis: '', status: 'draft', wordCount: 9,
      content: {
        type: 'doc',
        content: [
          { type: 'paragraph', content: [t('The '), t('tide', 'bold'), t(' was '), t('out', 'italic'), t('.')] },
          { type: 'horizontalRule' },
          { type: 'paragraph', content: [t('Edda waited for *nothing*.')] },
          { type: 'paragraph' },
        ],
      },
    },
    c2: {
      id: 'c2', title: 'Storm', synopsis: '', status: 'draft', wordCount: 1,
      content: { type: 'doc', content: [{ type: 'heading', attrs: { level: 2 }, content: [t('Later')] }, { type: 'paragraph', content: [t('Rain.')] }] },
    },
    c3: { id: 'c3', title: 'Cut', synopsis: '', status: 'draft', wordCount: 1, content: { type: 'doc', content: [{ type: 'paragraph', content: [t('Skip me.')] }] } },
  },
  codex: {},
  relationships: [],
  canvas: { positions: {} },
}

const manuscript = buildManuscript(project, { chapterIds: ['c1', 'c2'] })

describe('buildManuscript', () => {
  it('keeps order, drops unselected chapters and trailing empty paragraphs', () => {
    expect(manuscript.chapters.map((c) => c.title)).toEqual(['Arrival', 'Storm'])
    expect(manuscript.chapters[0].blocks.map((b) => b.kind)).toEqual(['paragraph', 'sceneBreak', 'paragraph'])
  })
})

describe('markdown and text', () => {
  it('writes Markdown with emphasis, escaped prose and scene breaks', () => {
    const md = toMarkdown(manuscript).data as string
    expect(md).toContain('# Salt & Iron')
    expect(md).toContain('## Arrival')
    expect(md).toContain('The **tide** was *out*.')
    expect(md).toContain('Edda waited for \\*nothing\\*.')
    expect(md).toContain('\n\n* * *\n\n')
    expect(md).toContain('### Later')
  })

  it('writes plain text', () => {
    const txt = toPlainText(manuscript).data as string
    expect(txt).toContain('ARRIVAL\n\nThe tide was out.')
    expect(txt).not.toContain('Skip me')
  })
})

describe('epub', () => {
  const file = toEpub(manuscript, { id: 'urn:uuid:test', now: new Date('2026-01-02T03:04:05Z') })
  const files = unzipSync(file.data as Uint8Array)

  it('is a valid EPUB container: stored mimetype first', () => {
    const bytes = file.data as Uint8Array
    // Local file header, then the name "mimetype", compression method 0 (stored).
    expect(strFromU8(bytes.slice(30, 38))).toBe('mimetype')
    expect(bytes[8]).toBe(0)
    expect(strFromU8(files.mimetype)).toBe('application/epub+zip')
    expect(Object.keys(files)).toContain('OEBPS/content.opf')
  })

  it('has escaped metadata and chapter XHTML', () => {
    expect(strFromU8(files['OEBPS/content.opf'])).toContain('<dc:title>Salt &amp; Iron</dc:title>')
    const ch1 = strFromU8(files['OEBPS/chapter-1.xhtml'])
    expect(ch1).toContain('<p>The <strong>tide</strong> was <em>out</em>.</p>')
    expect(ch1).toContain('<hr class="scene-break"/>')
    expect(strFromU8(files['OEBPS/nav.xhtml'])).toContain('<a href="chapter-2.xhtml">Storm</a>')
    expect(files['OEBPS/cover.xhtml']).toBeUndefined()
  })

  it('adds a cover image and page first in reading order', () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])
    const withCover = unzipSync(toEpub(manuscript, { cover: { name: 'c.png', mime: 'image/png', bytes } }).data as Uint8Array)
    const opf = strFromU8(withCover['OEBPS/content.opf'])
    expect(opf).toContain('href="cover.png" media-type="image/png" properties="cover-image"')
    expect(opf).toContain('<meta name="cover" content="cover-image"/>')
    expect(opf.indexOf('idref="cover"')).toBeLessThan(opf.indexOf('idref="title"'))
    expect(withCover['OEBPS/cover.png']).toEqual(bytes)
    expect(strFromU8(withCover['OEBPS/cover.xhtml'])).toContain('<img src="cover.png"')
  })
})

describe('export options', () => {
  it('rounds word counts the way manuscripts state them', () => {
    expect(approximateWords(0)).toBe(0)
    expect(approximateWords(42)).toBe(100)
    expect(approximateWords(7_349)).toBe(7_300)
    expect(approximateWords(74_501)).toBe(75_000)
  })

  it('recognizes cover images by content', () => {
    expect(imageMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
    expect(imageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe('image/png')
    expect(imageMime(strToU8('GIF89a'))).toBeNull()
  })

  it('builds the running header from surname and a short title', () => {
    expect(headerText('Salt & Iron', 'A. Writer')).toBe('Writer / SALT & IRON / ')
    expect(headerText('The Long Night of the Ember Lantern', '')).toBe('THE LONG NIGHT OF / ')
  })
})

describe('docx', () => {
  it('applies standard manuscript format', async () => {
    const file = await toDocx(manuscript, { ...STANDARD_MANUSCRIPT, pageSize: 'a4', font: 'Courier New' })
    const files = unzipSync(file.data as Uint8Array)
    const doc = strFromU8(files['word/document.xml'])
    expect(doc).toContain('about 100 words')
    expect(doc).toContain('w:w="11906"') // A4 width
    expect(doc).toContain('<w:titlePg/>')
    expect(strFromU8(files['word/styles.xml'])).toMatch(/w:line="480"/)
    expect(strFromU8(files['word/styles.xml'])).toContain('Courier New')
    const header = Object.keys(files).filter((f) => /^word\/header\d+\.xml$/.test(f)).map((f) => strFromU8(files[f])).join('')
    expect(header).toContain('Writer / SALT &amp; IRON / ')
    expect(header).toContain('PAGE')
  })

  it('produces a Word document containing the text', async () => {
    const file = await toDocx(manuscript)
    const files = unzipSync(file.data as Uint8Array)
    const xml = strFromU8(files['word/document.xml'])
    expect(xml).toContain('Arrival')
    expect(xml).toContain('tide')
    expect(xml).toContain('* * *')
    expect(xml).not.toContain('Skip me')
  })
})

describe('notes', () => {
  const note = (id: string, text: string) => ({ type: 'footnote', attrs: { id, text } })
  const withNotes: Project = {
    ...project,
    chapters: {
      ...project.chapters,
      c1: {
        ...project.chapters.c1,
        content: {
          type: 'doc',
          content: [
            { type: 'paragraph', content: [t('The tide'), note('a', 'Low water.'), t(' was out'), note('e', ' '), t('.')] },
            { type: 'paragraph', content: [t('Edda'), note('b', 'A name from the north.'), t(' waited.')] },
          ],
        },
      },
      c2: { ...project.chapters.c2, content: { type: 'doc', content: [{ type: 'paragraph', content: [t('Rain'), note('c', 'Heavy.'), t('.')] }] } },
    },
  }
  const build = (notes: 'foot' | 'chapter' | 'book') => buildManuscript(withNotes, { chapterIds: ['c1', 'c2'], notes })

  it('collects each chapter’s notes, numbered per chapter, leaving out empty ones', () => {
    const m = buildManuscript(withNotes, { chapterIds: ['c1', 'c2'] })
    expect(m.notes).toBe('foot')
    expect(m.chapters.map((c) => c.notes)).toEqual([['Low water.', 'A name from the north.'], ['Heavy.']])
    expect(m.chapters[0].blocks[0]).toEqual({
      kind: 'paragraph',
      inlines: [{ kind: 'text', text: 'The tide' }, { kind: 'note', n: 1 }, { kind: 'text', text: ' was out' }, { kind: 'text', text: '.' }],
    })
    expect(notesBefore(m)).toEqual([0, 2])
    expect(hasNotes(m)).toBe(true)
    expect(hasNotes(manuscript)).toBe(false)
  })

  it('writes Markdown footnotes after each chapter, or together at the end', () => {
    const md = toMarkdown(build('chapter')).data as string
    expect(md).toContain('The tide[^1-1] was out.')
    expect(md).toContain('[^1-1]: Low water.\n[^1-2]: A name from the north.\n\n## Storm')
    expect(md).toMatch(/\[\^2-1\]: Heavy\.\n$/)
    const book = toMarkdown(build('book')).data as string
    expect(book).toContain('## Notes\n\n### Arrival\n\n[^1-1]: Low water.')
    expect(book.indexOf('[^1-1]:')).toBeGreaterThan(book.indexOf('Rain'))
  })

  it('writes plain-text notes as [1]', () => {
    const txt = toPlainText(build('foot')).data as string
    expect(txt).toContain('The tide[1] was out.')
    expect(txt).toContain('Notes\n\n[1] Low water.\n[2] A name from the north.')
    expect(toPlainText(build('book')).data).toContain('NOTES\n\nArrival\n\n[1] Low water.')
  })

  it('links EPUB notes both ways: pop-up footnotes, endnotes, or a notes page', () => {
    const zip = (notes: 'foot' | 'chapter' | 'book') => unzipSync(toEpub(build(notes), { id: 'urn:uuid:test', now: new Date(0) }).data as Uint8Array)
    const foot = zip('foot')
    const ch1 = strFromU8(foot['OEBPS/chapter-1.xhtml'])
    expect(ch1).toContain('<a id="c1-r1" class="noteref" epub:type="noteref" href="#c1-n1"><sup>1</sup></a>')
    expect(ch1).toContain('<aside id="c1-n1" class="footnote" epub:type="footnote"><p><a href="#c1-r1">1.</a> Low water.</p></aside>')
    expect(foot['OEBPS/notes.xhtml']).toBeUndefined()

    const chapter = strFromU8(zip('chapter')['OEBPS/chapter-2.xhtml'])
    expect(chapter).toContain('<section class="endnotes" epub:type="endnotes"><h2>Notes</h2>')
    expect(chapter).toContain('<li id="c2-n1" epub:type="endnote"><p>Heavy. <a href="#c2-r1"')

    const book = zip('book')
    expect(strFromU8(book['OEBPS/chapter-2.xhtml'])).toContain('href="notes.xhtml#c2-n1"')
    expect(strFromU8(book['OEBPS/notes.xhtml'])).toContain('<h2>Storm</h2>')
    expect(strFromU8(book['OEBPS/notes.xhtml'])).toContain('<a href="chapter-2.xhtml#c2-r1"')
    const opf = strFromU8(book['OEBPS/content.opf'])
    expect(opf).toContain('<item id="notes" href="notes.xhtml"')
    expect(opf.indexOf('idref="notes"')).toBeGreaterThan(opf.indexOf('idref="ch2"'))
    expect(strFromU8(book['OEBPS/nav.xhtml'])).toContain('<a href="notes.xhtml">Notes</a>')
  })

  it('makes real Word footnotes, numbered through the book, or writes endnotes out', async () => {
    const foot = unzipSync((await toDocx(build('foot'))).data as Uint8Array)
    const footnotes = strFromU8(foot['word/footnotes.xml'])
    expect(footnotes).toContain('Low water.')
    expect(footnotes).toContain('Heavy.')
    const body = strFromU8(foot['word/document.xml'])
    expect(body.match(/<w:footnoteReference w:id="\d+"\/>/g)).toEqual(['<w:footnoteReference w:id="1"/>', '<w:footnoteReference w:id="2"/>', '<w:footnoteReference w:id="3"/>'])
    expect(body).not.toContain('Low water.')

    const end = strFromU8(unzipSync((await toDocx(build('chapter'))).data as Uint8Array)['word/document.xml'])
    expect(end).not.toContain('w:footnoteReference')
    expect(end).toContain('<w:vertAlign w:val="superscript"/>')
    expect(end.indexOf('Low water.')).toBeLessThan(end.indexOf('Storm'))
    const book = strFromU8(unzipSync((await toDocx(build('book'))).data as Uint8Array)['word/document.xml'])
    expect(book.indexOf('Low water.')).toBeGreaterThan(book.indexOf('Rain'))
  })
})
