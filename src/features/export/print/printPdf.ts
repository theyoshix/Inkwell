/**
 * The print-book exporter: the inside of a paperback, ready to send to a
 * printer. Pages are the size of the trimmed book, margins mirror and widen
 * with its thickness, chapters start on the right, and every font is
 * embedded. Loaded on demand by the export dialog.
 */
import { PDFDocument, rgb } from 'pdf-lib'
import type { ExportFile, Manuscript } from '../manuscript'
import { LINE_HEIGHT, layoutParagraphs, manuscriptParagraphs, type LayoutParagraph, type Look } from '../writers/pdfLayout'
import { PLAIN_DESIGN, type BookDesign } from '../design/bookDesign'
import { drawnOrnament } from '../design/ornaments'
import { appFontFiles, typeSetter, type FaceStyle, type FontFiles } from './bookFonts'
import { EmbeddedFaces } from './embedFace'
import { insideMargin, KDP_PAGES, outerMargins, trimSize, type PrintOptions } from './printOptions'

const INCH = 72
/** The size of page numbers and running heads. */
const SMALL = 9

/** Every piece of text to be set, with its style. */
function* textsOf(paragraphs: LayoutParagraph[]): Generator<{ text: string; style: FaceStyle }> {
  for (const p of paragraphs) {
    if (p.marker) yield { text: p.marker, style: {} }
    if (p.dropCap) {
      const { mark, letter, italic, display, plain } = p.dropCap
      yield { text: mark + letter, style: plain }
      yield { text: letter, style: { italic, display } }
    }
    for (const r of p.runs) {
      if (r.text !== '\n') yield { text: r.text, style: r }
      if (r.footnote) yield* textsOf([r.footnote])
    }
  }
}

/** Build the PDF of a printed book's pages. */
export async function toPrintPdf(m: Manuscript, options: PrintOptions, design: BookDesign = PLAIN_DESIGN, files: FontFiles = appFontFiles): Promise<ExportFile> {
  const { width, height } = trimSize(options.trim)
  const look: Look = {
    pageHeight: height, size: options.size, spacing: options.leading / LINE_HEIGHT, indent: options.size * 1.5, noteSize: Math.max(8, options.size - 2.5), chapterTop: height * 0.25,
    book: { justify: options.justify, chaptersOnRight: options.chaptersOnRight, design },
  }
  const paragraphs = manuscriptParagraphs(m, look)
  const type = await typeSetter(options.font, [...textsOf(paragraphs), { text: `0123456789…${m.title}`, style: {} }, { text: `${m.title}${m.author}…`, style: { italic: true } }], files)

  // More pages need a wider inside margin, which can make more pages: widen it until it's enough.
  const outer = outerMargins(width)
  const layout = (inside: number) => layoutParagraphs(paragraphs, { width, height, margin: outer.outside, book: { ...outer, inside }, capHeight: type.capHeight }, (t, style, size) => type.width(t, style) * size)
  let inside = insideMargin(0)
  let laid = layout(inside)
  while (insideMargin(laid.pageCount) > inside) {
    inside = insideMargin(laid.pageCount)
    laid = layout(inside)
  }

  const doc = await PDFDocument.create()
  doc.setTitle(m.title)
  if (m.author) doc.setAuthor(m.author)
  doc.setCreator('Inkwell')
  doc.setProducer('Inkwell')
  // Both sides of the last leaf.
  const count = laid.pageCount + (laid.pageCount % 2)
  const pages = Array.from({ length: count }, () => doc.addPage([width, height]))
  const faces = new EmbeddedFaces(doc)
  const ink = rgb(0, 0, 0)

  const printed = new Set<number>()
  for (const item of laid.items) {
    printed.add(item.page)
    const page = pages[item.page]
    const y = height - item.baseline
    page.pushOperators(...faces.draw(type.set(item.text, item), item.x, y, item.size, item.spacing))
    const thickness = Math.max(0.5, item.size / 18)
    const line = (at: number) => page.drawLine({ start: { x: item.x, y: at }, end: { x: item.x + item.width, y: at }, thickness, color: ink })
    if (item.underline) line(y - item.size * 0.12)
    if (item.strike) line(y + item.size * 0.3)
  }
  for (const rule of laid.rules) {
    const y = height - rule.y
    pages[rule.page].drawLine({ start: { x: rule.x, y }, end: { x: rule.x + rule.width, y }, thickness: 0.5, color: ink })
  }

  for (const { page, id, x, y, size } of laid.ornaments) {
    const drawn = drawnOrnament(id)
    if (drawn) pages[page].drawSvgPath(drawn.path, { x, y: height - y, scale: drawn.scale * size, color: ink })
  }

  const textWidth = width - inside - outer.outside
  const centred = (text: string, i: number, y: number, style: FaceStyle) => {
    const w = type.width(text, style) * SMALL
    pages[i].pushOperators(...faces.draw(type.set(text, style), (i % 2 ? outer.outside : inside) + (textWidth - w) / 2, y, SMALL))
  }
  /** A running head that fits the line: whole words, then "…". */
  const short = (text: string) => {
    const words = text.trim().split(/\s+/)
    let cut = words.length
    const joined = () => words.slice(0, cut).join(' ') + (cut < words.length ? '…' : '')
    while (cut > 1 && type.width(joined(), { italic: true }) * SMALL > textWidth) cut--
    return joined()
  }
  const heads = [short(m.title), short(m.author || m.title)]
  for (const i of printed) {
    const opening = laid.openings.get(i)
    if (opening === 'title') continue
    centred(String(i + 1), i, 0.45 * INCH, {})
    if (options.runningHeads && !opening) centred(heads[i % 2], i, height - 0.5 * INCH, { italic: true })
  }
  faces.finish()

  const { missing } = type
  const warnings = [
    ...(missing.size ? [`No font here can show ${[...missing].slice(0, 8).join(' ')}${missing.size > 8 ? ' …' : ''}, so they appear as "?".`] : []),
    ...(count < KDP_PAGES.min ? [`Amazon KDP prints paperbacks of ${KDP_PAGES.min} pages or more.`] : []),
    ...(count > KDP_PAGES.max ? [`Amazon KDP prints paperbacks of up to ${KDP_PAGES.max} pages. A larger size or smaller type would shorten it.`] : []),
  ]
  const inches = (points: number) => `${Number((points / INCH).toFixed(3))} in`
  return {
    fileName: `${m.title} - print.pdf`,
    mime: 'application/pdf',
    data: await doc.save(),
    summary: `It has ${count} pages, which your cover’s spine depends on. The inside margin is ${inches(inside)}.`,
    ...(warnings.length && { warnings }),
  }
}
