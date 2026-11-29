import { strFromU8, strToU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { buildManuscript } from './manuscript'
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
