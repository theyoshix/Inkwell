/**
 * A printed book's pages, set but not yet drawn: every glyph, line and
 * ornament in its place. The PDF (printPdf.ts) and the preview
 * (preview/drawPage.ts) draw the same ones, so what's previewed is what's
 * printed.
 */
import { missingPictures, type Manuscript } from '../manuscript'
import { LINE_HEIGHT, layoutParagraphs, manuscriptParagraphs, type LaidOut, type LayoutParagraph, type Look, type PageStart, type PlacedBlock, type PlacedOrnament, type PlacedPicture, type PlacedRule } from '../writers/pdfLayout'
import { PLAIN_DESIGN, type BookDesign } from '../design/bookDesign'
import { appFontFiles, typeSetter, type FaceStyle, type FontFiles, type SetGlyph } from './bookFonts'
import { insideMargin, KDP_PAGES, outerMargins, trimSize, type PrintOptions } from './printOptions'

const INCH = 72
/** The size of page numbers and running heads. */
const SMALL = 9

/** Glyphs in a row, ready to draw. Points, from the top left of the page. */
export interface PlacedGlyphs {
  /** 0-based page index. */
  page: number
  x: number
  baseline: number
  size: number
  /** Added to every space, to stretch a justified line. */
  spacing: number
  glyphs: readonly SetGlyph[]
}

/** A line to draw: under or through text, or over footnotes. `y` is its middle, from the top. */
export interface PlacedLine extends PlacedRule {
  thickness: number
}

/** A book, page by page. */
export interface PrintBook {
  width: number
  height: number
  /** Always even: both sides of every leaf. */
  pageCount: number
  text: PlacedGlyphs[]
  lines: PlacedLine[]
  ornaments: PlacedOrnament[]
  pictures: PlacedPicture[]
  /** The pictures' data, by id. */
  images: Record<string, string>
  /** Whether pictures are printed in shades of grey. */
  gray: boolean
  /** How far pictures run past the page's edge, to be trimmed off with it: none unless one fills a page. */
  bleed: number
  /** Where each block of the chapters is, and the pages the writer started. */
  blocks: PlacedBlock[]
  marks: LaidOut['marks']
  /** Where each chapter and page of its own begins. */
  starts: PageStart[]
  /** The page count and margin, in a sentence or two. */
  summary: string
  warnings: string[]
}

/** Dots to the inch a picture needs to print sharp. */
export const PRINT_DOTS = 300
/** What printers ask for past the page's edge: an eighth of an inch. */
const BLEED = INCH / 8

/** How many of a picture's own dots go to an inch where it's placed. */
export function dotsPerInch({ w, h, width, height, full }: Pick<PlacedPicture, 'w' | 'h' | 'width' | 'height' | 'full'>): number {
  // A full one is as large as covers the page and its bleed.
  const points = full ? Math.max((width + BLEED) / w, (height + BLEED * 2) / h) : width / w
  return Math.round(INCH / points)
}

/** Every piece of text to be set, with its style. */
function* textsOf(paragraphs: LayoutParagraph[]): Generator<{ text: string; style: FaceStyle }> {
  for (const p of paragraphs) {
    if (p.marker) yield { text: p.marker, style: {} }
    if (p.dropCap) {
      const { mark, letter, italic, display, plain } = p.dropCap
      yield { text: mark + letter, style: plain }
      yield { text: letter, style: { italic, display } }
    }
    if (p.picture?.under) yield* textsOf([p.picture.under])
    for (const r of p.runs) {
      if (r.text !== '\n') yield { text: r.text, style: r }
      if (r.footnote) yield* textsOf([r.footnote])
    }
  }
}

/** Set a manuscript as the pages of a book. */
export async function setPrintBook(m: Manuscript, options: PrintOptions, design: BookDesign = PLAIN_DESIGN, files: FontFiles = appFontFiles): Promise<PrintBook> {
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

  // Both sides of the last leaf.
  const pageCount = laid.pageCount + (laid.pageCount % 2)
  const lines: PlacedLine[] = laid.rules.map((r) => ({ ...r, thickness: 0.5 }))
  const printed = new Set<number>()
  const text = laid.items.map((item): PlacedGlyphs => {
    const { page, x, baseline, size, width: across } = item
    printed.add(page)
    const thickness = Math.max(0.5, size / 18)
    if (item.underline) lines.push({ page, x, y: baseline + size * 0.12, width: across, thickness })
    if (item.strike) lines.push({ page, x, y: baseline - size * 0.3, width: across, thickness })
    return { page, x, baseline, size, spacing: item.spacing ?? 0, glyphs: type.set(item.text, item) }
  })

  const textWidth = width - inside - outer.outside
  const centred = (words: string, page: number, baseline: number, style: FaceStyle) => {
    const w = type.width(words, style) * SMALL
    text.push({ page, x: (page % 2 ? outer.outside : inside) + (textWidth - w) / 2, baseline, size: SMALL, spacing: 0, glyphs: type.set(words, style) })
  }
  /** A running head that fits the line: whole words, then "…". */
  const short = (full: string) => {
    const words = full.trim().split(/\s+/)
    let cut = words.length
    const joined = () => words.slice(0, cut).join(' ') + (cut < words.length ? '…' : '')
    while (cut > 1 && type.width(joined(), { italic: true }) * SMALL > textWidth) cut--
    return joined()
  }
  const heads = [short(m.title), short(m.author || m.title)]
  for (const i of printed) {
    const opening = laid.openings.get(i)
    if (opening === 'title') continue
    centred(String(i + 1), i, height - 0.45 * INCH, {})
    if (options.runningHeads && !opening) centred(heads[i % 2], i, 0.5 * INCH, { italic: true })
  }

  const { missing } = type
  const { pictures } = laid
  const bleed = pictures.some((p) => p.full) ? BLEED : 0
  const soft = [...new Set(pictures.filter((p) => dotsPerInch(p) < PRINT_DOTS).map((p) => p.name || 'a picture'))]
  return {
    width, height, pageCount, text, lines, ornaments: laid.ornaments, starts: laid.starts,
    pictures, images: m.images ?? {}, gray: options.pictures === 'gray', bleed, blocks: laid.blocks, marks: laid.marks,
    summary: `It has ${pageCount} pages, which your cover’s spine depends on. The inside margin is ${Number((inside / INCH).toFixed(3))} in.${bleed ? ' It has full-page pictures, so tell the printer that it has bleed.' : ''}`,
    warnings: [
      ...missingPictures(m),
      ...(soft.length ? [`May look soft in print, with fewer than ${PRINT_DOTS} dots to the inch: ${soft.join(', ')}. A larger file, or a smaller size on the page, would be sharper.`] : []),
      ...(missing.size ? [`No font here can show ${[...missing].slice(0, 8).join(' ')}${missing.size > 8 ? ' …' : ''}, so they appear as "?".`] : []),
      ...(pageCount < KDP_PAGES.min ? [`Amazon KDP prints paperbacks of ${KDP_PAGES.min} pages or more.`] : []),
      ...(pageCount > KDP_PAGES.max ? [`Amazon KDP prints paperbacks of up to ${KDP_PAGES.max} pages. A larger size or smaller type would shorten it.`] : []),
    ],
  }
}
