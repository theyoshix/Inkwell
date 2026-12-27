/**
 * The print-book exporter: the inside of a paperback, ready to send to a
 * printer. Pages are the size of the trimmed book, margins mirror and widen
 * with its thickness, chapters start on the right, and every font is
 * embedded. printBook.ts sets the pages; this draws them. Loaded on demand by
 * the export dialog.
 */
import { PDFDocument, rgb } from 'pdf-lib'
import type { ExportFile, Manuscript } from '../manuscript'
import { PLAIN_DESIGN, type BookDesign } from '../design/bookDesign'
import { drawnOrnament } from '../design/ornaments'
import { appFontFiles, type FontFiles } from './bookFonts'
import { EmbeddedFaces } from './embedFace'
import { setPrintBook } from './printBook'
import type { PrintOptions } from './printOptions'

/** Build the PDF of a printed book's pages. */
export async function toPrintPdf(m: Manuscript, options: PrintOptions, design: BookDesign = PLAIN_DESIGN, files: FontFiles = appFontFiles): Promise<ExportFile> {
  const book = await setPrintBook(m, options, design, files)
  const { width, height } = book
  const doc = await PDFDocument.create()
  doc.setTitle(m.title)
  if (m.author) doc.setAuthor(m.author)
  doc.setCreator('Inkwell')
  doc.setProducer('Inkwell')
  const pages = Array.from({ length: book.pageCount }, () => doc.addPage([width, height]))
  const faces = new EmbeddedFaces(doc)
  const ink = rgb(0, 0, 0)

  // A PDF measures from the foot of the page.
  for (const t of book.text) pages[t.page].pushOperators(...faces.draw(t.glyphs, t.x, height - t.baseline, t.size, t.spacing))
  for (const { page, x, y, width: across, thickness } of book.lines) pages[page].drawLine({ start: { x, y: height - y }, end: { x: x + across, y: height - y }, thickness, color: ink })
  for (const { page, id, x, y, size } of book.ornaments) {
    const drawn = drawnOrnament(id)
    if (drawn) pages[page].drawSvgPath(drawn.path, { x, y: height - y, scale: drawn.scale * size, color: ink })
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
