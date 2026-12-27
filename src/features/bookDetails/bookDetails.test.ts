// @vitest-environment happy-dom
import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { newBookOf, newSeries, splitSeries } from '@/domain/series'
import type { Project } from '@/domain/types'
import { PLAIN_DESIGN } from '@/features/export/design/bookDesign'
import { buildManuscript, textBlocks } from '@/features/export/manuscript'
import { toEpub } from '@/features/export/writers/epub'
import { manuscriptParagraphs, type Look } from '@/features/export/writers/pdfLayout'
import { fromBackup, toBackup } from '@/features/project/backups'
import { createProjectFromTemplate } from '@/features/project/templates'
import { copyrightText, coverOf, isbnDigits, matterOf, setCover, setDetails, usualCopyright } from './bookDetails'

const JPEG = `data:image/jpeg;base64,${btoa('\xff\xd8\xff\xe0abc')}`
const book = (details: Project['bookDetails'] = {}) => setDetails(createProjectFromTemplate('sample', 'Ash', 'A. Writer'), details)
const full = () => book({ subtitle: 'A novel', publisher: 'Marsh Press', isbn: '978-0-306-40615-7', isbnEbook: '9780306406157', copyright: 'Copyright © 2026\n\nAll rights reserved.', dedication: 'For Wren\nand Sam', aboutAuthor: 'A. Writer writes.', alsoBy: 'Ember\nFlood' })

describe('book details', () => {
  it('keeps what’s filled in, and nothing else', () => {
    const p = book({ subtitle: 'A novel' })
    expect(p.bookDetails).toEqual({ subtitle: 'A novel' })
    expect(setDetails(p, { subtitle: '' })).not.toHaveProperty('bookDetails')
    expect(matterOf(book())).toBeUndefined()
    expect(matterOf({ ...book(), synopses: { blurb: ' A light. ' } })).toEqual({ description: 'A light.' })
  })

  it('keeps the cover among the project’s images, and drops one that’s replaced', () => {
    const one = setCover(book({ publisher: 'P' }), { id: 'img_1', data: JPEG })
    expect(coverOf(one)).toMatchObject({ mime: 'image/jpeg' })
    const two = setCover(one, { id: 'img_2', data: JPEG })
    expect(Object.keys(two.images!)).toContain('img_2')
    expect(Object.keys(two.images!)).not.toContain('img_1')
    const none = setCover(two, null)
    expect(none.bookDetails).toEqual({ publisher: 'P' })
    expect(coverOf(none)).toBeNull()
    expect(coverOf({ ...one, images: {} })).toBeNull()
  })

  it('keeps the present cover when a backup is restored', () => {
    const then = setCover(book({ dedication: 'Then' }), { id: 'img_1', data: JPEG })
    const now = setCover(setDetails(then, { dedication: 'Now' }), { id: 'img_2', data: JPEG })
    expect(fromBackup(toBackup(then), now).bookDetails).toEqual({ dedication: 'Then', cover: 'img_2' })
    expect(fromBackup(toBackup(book()), book()).bookDetails).toBeUndefined()
  })

  it('belongs to the book in a series, and a new one starts with its author', () => {
    const p = setCover(full(), { id: 'img_1', data: JPEG })
    const inSeries = { ...p, series: newSeries(p, 'Marsh') }
    const { world, book: own } = splitSeries(inSeries)
    expect(own.images).toHaveProperty('img_1')
    expect(world.images).not.toHaveProperty('img_1')
    expect(newBookOf(inSeries, 'Two').bookDetails).toEqual({ publisher: 'Marsh Press', aboutAuthor: 'A. Writer writes.' })
  })

  it('checks ISBNs', () => {
    expect(isbnDigits('ISBN-13: 978-0-306-40615-7')).toBe('9780306406157')
    expect(isbnDigits('0-8044-2957-X')).toBe('080442957X')
    for (const wrong of ['978-0-306-40615-8', '123', '', 'X804429570']) expect(isbnDigits(wrong), wrong).toBeNull()
  })

  it('writes the copyright page, with the format’s own ISBN', () => {
    expect(usualCopyright('A. Writer', 2026)).toMatch(/^Copyright © 2026 A\. Writer\n\n/)
    expect(copyrightText({ copyright: 'C', isbn: 'ISBN 1', isbnEbook: '2' }, 'print')).toBe('C\n\nISBN 1')
    expect(copyrightText({ copyright: 'C', isbnEbook: '2' }, 'print')).toBe('C')
    expect(copyrightText({ isbn: '1' }, 'print')).toBe('')
  })
})

describe('the pages in a finished book', () => {
  it('are only brought when asked', () => {
    expect(buildManuscript(full())).not.toHaveProperty('matter')
    expect(buildManuscript(full(), { matter: true }).matter).toMatchObject({ subtitle: 'A novel' })
    expect(textBlocks('a\nb\n \nc')).toEqual([
      { kind: 'paragraph', inlines: [{ kind: 'text', text: 'a' }, { kind: 'break' }, { kind: 'text', text: 'b' }] },
      { kind: 'paragraph', inlines: [{ kind: 'text', text: 'c' }] },
    ])
  })

  it('go round the story in print', () => {
    const look: Look = { pageHeight: 600, size: 11, spacing: 1, indent: 16, noteSize: 9, chapterTop: 150, book: { justify: true, chaptersOnRight: true, design: PLAIN_DESIGN } }
    const m = buildManuscript(full(), { matter: true })
    const all = manuscriptParagraphs(m, look)
    const at = (text: string) => all.findIndex((p) => p.runs[0]?.text === text)
    const order = ['Ash', 'A novel', 'A. Writer', 'Marsh Press', 'Copyright © 2026', 'ISBN 978-0-306-40615-7', 'For Wren', m.chapters[0].title, 'About the author', 'Also by A. Writer'].map(at)
    expect(order).not.toContain(-1)
    expect(order).toEqual([...order].sort((a, b) => a - b))
    expect(all[order[4]]).toMatchObject({ pageBreakBefore: true, opens: 'title' })
    expect(all[order[4]].onRight).toBeUndefined()
    expect(all[order[6]]).toMatchObject({ onRight: true, opens: 'title' })
  })

  it('go round the story in an e-book, which its ISBN identifies', () => {
    const m = buildManuscript({ ...full(), synopses: { blurb: 'Light & ash.' } }, { matter: true })
    const files = unzipSync(toEpub(m, { now: new Date(0), id: 'x' }).data as Uint8Array)
    const read = (name: string) => strFromU8(files[`OEBPS/${name}`])
    const opf = read('content.opf')
    expect(opf).toContain('>urn:isbn:9780306406157<')
    expect(opf).toContain('<dc:publisher>Marsh Press</dc:publisher>')
    expect(opf).toContain('<dc:description>Light &amp; ash.</dc:description>')
    const spine = [...opf.matchAll(/itemref idref="([^"]+)"/g)].map((x) => x[1])
    expect(spine).toEqual(['title', 'page-copyright', 'page-dedication', ...m.chapters.map((_, i) => `ch${i + 1}`), 'page-aboutAuthor', 'page-alsoBy'])
    expect(read('dedication.xhtml')).toContain('<section class="dedication" epub:type="dedication"><p>For Wren<br/>and Sam</p></section>')
    expect(read('nav.xhtml')).toContain('<a href="aboutAuthor.xhtml">About the author</a>')
    expect(read('nav.xhtml')).not.toContain('dedication')
  })
})
