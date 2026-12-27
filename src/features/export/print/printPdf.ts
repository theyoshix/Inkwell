/**
 * The print-book exporter: the inside of a paperback, ready to send to a
 * printer. Pages are the size of the trimmed book, margins mirror and widen
 * with its thickness, chapters start on the right, and every font is
 * embedded. printBook.ts sets the pages; this draws them. Loaded on demand by
 * the export dialog.
 */
import { PDFDocument, rgb } from 'pdf-lib'
import { toGray } from '@/lib/images/images'
import type { ExportFile, Manuscript } from '../manuscript'
import { PLAIN_DESIGN, type BookDesign } from '../design/bookDesign'
import { drawnOrnament } from '../design/ornaments'
import { appFontFiles, type FontFiles } from './bookFonts'
import { EmbeddedFaces } from './embedFace'
import { drawPictures } from './pdfPictures'
import { setPrintBook } from './printBook'
import type { PrintOptions } from './printOptions'

/** Build the PDF of a printed book's pages. (`files` and `gray` are for tests: the fonts, and what takes a picture's color out.) */
export async function toPrintPdf(m: Manuscript, options: PrintOptions, design: BookDesign = PLAIN_DESIGN, files: FontFiles = appFontFiles, gray: (dataUrl: string) => Promise<string> = toGray): Promise<ExportFile> {
  const book = await setPrintBook(m, options, design, files)
  const { width, height, bleed } = book
  const doc = await PDFDocument.create()
  doc.setTitle(m.title)
  if (m.author) doc.setAuthor(m.author)
  doc.setCreator('Inkwell')
  doc.setProducer('Inkwell')
  const pages = Array.from({ length: book.pageCount }, () => doc.addPage([width + bleed, height + bleed * 2]))
  // Bleed goes on the three sides that are cut: all but the spine's, which is on the right of left-hand pages.
  const side = (page: number) => (page % 2 ? bleed : 0)
  if (bleed) pages.forEach((p, i) => p.setTrimBox(side(i), bleed, width, height))
  const faces = new EmbeddedFaces(doc)
  const ink = rgb(0, 0, 0)

  // A PDF measures from the foot of the page.
  const up = (y: number) => height + bleed - y
  // Under the text: nothing is drawn over a picture, but a caption is never lost.
  await drawPictures(doc, pages, book.pictures, book.images, { width: width + bleed, height: height + bleed * 2 }, (page) => ({ x: side(page), y: bleed }), book.gray ? gray : undefined)
  for (const t of book.text) pages[t.page].pushOperators(...faces.draw(t.glyphs, t.x + side(t.page), up(t.baseline), t.size, t.spacing))
  for (const { page, x, y, width: across, thickness } of book.lines) pages[page].drawLine({ start: { x: x + side(page), y: up(y) }, end: { x: x + side(page) + across, y: up(y) }, thickness, color: ink })
  for (const { page, id, x, y, size } of book.ornaments) {
    const drawn = drawnOrnament(id)
    if (drawn) pages[page].drawSvgPath(drawn.path, { x: x + side(page), y: up(y), scale: drawn.scale * size, color: ink })
  }
  faces.finish()

  return {
    fileName: `${m.title} - print.pdf`,
    mime: 'application/pdf',
    data: await doc.save(),
    summary: book.summary,
    ...(book.warnings.length && { warnings: book.warnings }),
  }
}
