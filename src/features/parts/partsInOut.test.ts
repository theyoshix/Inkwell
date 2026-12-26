import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import type { Project } from '@/domain/types'
import { buildManuscript } from '@/features/export/manuscript'
import { STANDARD_MANUSCRIPT } from '@/features/export/options'
import { toDocx } from '@/features/export/writers/docx'
import { toEpub } from '@/features/export/writers/epub'
import { layoutParagraphs, manuscriptLook, manuscriptParagraphs, PDF_PAGE, INCH } from '@/features/export/writers/pdfLayout'
import { toMarkdown, toPlainText } from '@/features/export/writers/text'
import { bringIn } from '@/features/import/bringIn'
import { parseDocx, parseMarkdown, parseText } from '@/features/import/parseManuscript'
import { createProjectFromTemplate } from '@/features/project/templates'
import { addPart, bookSections, newPart } from './parts'

const chapter = (title: string, part?: string) => ({ title, part, wordCount: 2, content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: `${title} words.` }] }] } })
const blank = { ...createProjectFromTemplate('blank', 'Salt', ''), chapterOrder: [], chapters: {} } as Project
const project = addPart(bringIn(blank, { chapters: [chapter('Before'), chapter('Arrival', 'Part One'), chapter('Storm', 'Part One'), chapter('Thaw', 'Part Two')], entries: [] }).project, newPart('Part Three'))
const book = buildManuscript(project)

/** Parts and their chapters' titles. */
const outline = (p: Project) => bookSections(p).map((s) => [s.part?.title ?? null, s.chapterIds.map((id) => p.chapters[id].title)])
const read = (m: ReturnType<typeof parseText>) => m.chapters.map((c) => [c.part ?? null, c.title])

describe('parts going out', () => {
  it('begin with their first chapter that’s included; empty ones are left out', () => {
    expect(book.chapters.map((c) => c.startsPart ?? null)).toEqual([null, 'Part One', null, 'Part Two'])
    const some = buildManuscript(project, { chapterIds: project.chapterOrder.slice(2) })
    expect(some.chapters.map((c) => [c.title, c.startsPart])).toEqual([['Storm', 'Part One'], ['Thaw', 'Part Two']])
  })

  it('are headings over their chapters in Markdown and text, and go with the titles', () => {
    expect(toMarkdown(book).data).toContain('Before words.\n\n# Part One\n\n## Arrival')
    expect(toPlainText(book).data).toContain('PART TWO\n\n\nTHAW')
    expect(toMarkdown(buildManuscript(project, { includeTitles: false })).data).not.toContain('Part One')
  })

  it('have a page and hold their chapters in an EPUB’s contents', () => {
    const files = unzipSync(toEpub({ ...book, chapters: [...book.chapters, { title: 'Codex', blocks: [], notes: [], backMatter: true }] }).data as Uint8Array)
    const nav = strFromU8(files['OEBPS/nav.xhtml']).replace(/\s*\n\s*/g, '')
    expect(nav).toContain(
      '<ol><li><a href="chapter-1.xhtml">Before</a></li><li><a href="part-2.xhtml">Part One</a><ol><li><a href="chapter-2.xhtml">Arrival</a></li><li><a href="chapter-3.xhtml">Storm</a></li></ol></li>' +
        '<li><a href="part-4.xhtml">Part Two</a><ol><li><a href="chapter-4.xhtml">Thaw</a></li></ol></li><li><a href="chapter-5.xhtml">Codex</a></li></ol>',
    )
    expect(strFromU8(files['OEBPS/part-2.xhtml'])).toContain('<h1>Part One</h1>')
    const opf = strFromU8(files['OEBPS/content.opf'])
    expect([...opf.matchAll(/idref="([^"]+)"/g)].map((m) => m[1])).toEqual(['title', 'ch1', 'part2', 'ch2', 'ch3', 'part4', 'ch4', 'ch5'])
    expect(opf).toContain('<item id="part4" href="part-4.xhtml"')
  })

  it('have a page of their own in a PDF', () => {
    const paragraphs = manuscriptParagraphs(book, manuscriptLook(STANDARD_MANUSCRIPT))
    const { items } = layoutParagraphs(paragraphs, { ...PDF_PAGE.letter, margin: INCH }, (t, _s, size) => t.length * size * 0.5)
    const page = (text: string) => items.find((i) => i.text === text)?.page
    expect(['Before', 'Part One', 'Arrival', 'Storm', 'Part Two', 'Thaw'].map(page)).toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('parts coming in', () => {
  it('come back from Word with their chapters', async () => {
    const file = await toDocx(book)
    const back = parseDocx(file.data as Uint8Array, 'Salt.docx')
    expect(read(back).slice(-3)).toEqual([['Part One', 'Arrival'], ['Part One', 'Storm'], ['Part Two', 'Thaw']])
    expect(outline(bringIn(blank, { chapters: back.chapters, entries: [] }).project).slice(-2)).toEqual([['Part One', ['Arrival', 'Storm']], ['Part Two', ['Thaw']]])
  })

  it('are read from Markdown headings over the chapters', () => {
    const m = parseMarkdown('# Part One\n\n## Arrival\n\nWords.\n\n## Storm\n\nMore.\n\n# Part Two\n\n## Thaw\n\nLast.', 'salt.md')
    expect(read(m)).toEqual([['Part One', 'Arrival'], ['Part One', 'Storm'], ['Part Two', 'Thaw']])
    // Ordinary headings inside chapters still aren't chapters.
    expect(read(parseMarkdown('# Arrival\n\nWords.\n\n## Later\n\nMore.\n\n# Storm\n\nLast.', 'salt.md'))).toEqual([[null, 'Arrival'], [null, 'Storm']])
  })

  it('are lines with only chapters under them in plain text', () => {
    expect(read(parseText('Part One\n\nChapter 1\n\nWords.\n\nPart Two\n\nChapter 2\n\nLast.', 'salt.txt'))).toEqual([['Part One', 'Chapter 1'], ['Part Two', 'Chapter 2']])
    // With writing of its own it's a chapter.
    expect(read(parseText('Part One\n\nWords.\n\nPart Two\n\nLast.', 'salt.txt'))).toEqual([[null, 'Part One'], [null, 'Part Two']])
  })
})
