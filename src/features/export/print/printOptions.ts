/**
 * How a printed book is set: its size once trimmed, typeface, and margins
 * wide enough for its binding. Remembered between exports (localStorage).
 */
const INCH = 72
const MM = INCH / 25.4

/** A typeface offered for print. */
export type BookFontId = 'eb-garamond' | 'literata' | 'atkinson-hyperlegible'

/** The typefaces for print, in the order they're offered. */
export const BOOK_FONTS: readonly { id: BookFontId; label: string }[] = [
  { id: 'eb-garamond', label: 'EB Garamond (classic)' },
  { id: 'literata', label: 'Literata (sturdy)' },
  { id: 'atkinson-hyperlegible', label: 'Atkinson Hyperlegible (easy to read)' },
]

/** The sizes a book can be cut to: ones Amazon KDP and most printers take for a paperback in black. */
export const TRIM_SIZES = [
  { id: '5x8', label: '5 × 8 in', width: 5 * INCH, height: 8 * INCH },
  { id: 'b-format', label: '129 × 198 mm (UK paperback)', width: 129 * MM, height: 198 * MM },
  { id: '5.25x8', label: '5.25 × 8 in', width: 5.25 * INCH, height: 8 * INCH },
  { id: '5.5x8.5', label: '5.5 × 8.5 in', width: 5.5 * INCH, height: 8.5 * INCH },
  { id: 'a5', label: 'A5 (148 × 210 mm)', width: 148 * MM, height: 210 * MM },
  { id: '6x9', label: '6 × 9 in', width: 6 * INCH, height: 9 * INCH },
  { id: 'royal', label: '6.14 × 9.21 in (royal)', width: 6.14 * INCH, height: 9.21 * INCH },
] as const

/** A size a book can be cut to. */
export type TrimId = (typeof TRIM_SIZES)[number]['id']

/** Type sizes offered, in points. */
export const PRINT_SIZES = [10, 10.5, 11, 11.5, 12, 13, 14, 16] as const

/** Line spacings offered: from one line to the next, as a multiple of the type size. */
export const PRINT_LEADING = [
  { value: 1.25, label: 'Snug' },
  { value: 1.35, label: 'Normal' },
  { value: 1.5, label: 'Open' },
] as const

/** The print settings. */
export interface PrintOptions {
  trim: TrimId
  font: BookFontId
  /** Type size, in points. */
  size: (typeof PRINT_SIZES)[number]
  leading: (typeof PRINT_LEADING)[number]['value']
  /** Lines reach both margins. */
  justify: boolean
  /** Every chapter starts on a right-hand page, not just the first. */
  chaptersOnRight: boolean
  /** The author's name over left-hand pages and the title over right-hand ones. */
  runningHeads: boolean
  /** Pictures as they are, or in shades of grey for a book printed in black. */
  pictures: 'color' | 'gray'
}

/** What a novel is most often set like. */
export const PRINT_DEFAULTS: PrintOptions = { trim: '5.5x8.5', font: 'eb-garamond', size: 11.5, leading: 1.35, justify: true, chaptersOnRight: true, runningHeads: true, pictures: 'color' }

/** A trim size by id. */
export const trimSize = (id: TrimId) => TRIM_SIZES.find((t) => t.id === id)!

/** The fewest and most pages Amazon KDP prints as a paperback in black on white. */
export const KDP_PAGES = { min: 24, max: 828 }

/** The narrowest inside margin Amazon KDP allows for a number of pages, in inches: thicker books swallow more of it. */
const kdpInside = (pages: number) => (pages <= 150 ? 0.375 : pages <= 300 ? 0.5 : pages <= 500 ? 0.625 : pages <= 700 ? 0.75 : 0.875)

/** The inside margin for a number of pages, in points: a quarter inch more than the least allowed, so nothing disappears into the spine. */
export const insideMargin = (pages: number) => (kdpInside(pages) + 0.25) * INCH

/** The other three margins for a page width, in points. */
export const outerMargins = (width: number) => ({ top: 0.8 * INCH, bottom: 0.8 * INCH, outside: (width < 5.6 * INCH ? 0.5 : 0.625) * INCH })

/** Print settings read back, field by field: anything unknown takes the usual value. */
export function readPrintOptions(raw: unknown): PrintOptions {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<PrintOptions>
  const d = PRINT_DEFAULTS
  const flag = (v: unknown, usual: boolean) => (typeof v === 'boolean' ? v : usual)
  return {
    trim: TRIM_SIZES.find((t) => t.id === o.trim)?.id ?? d.trim,
    font: BOOK_FONTS.find((f) => f.id === o.font)?.id ?? d.font,
    size: PRINT_SIZES.find((s) => s === o.size) ?? d.size,
    leading: PRINT_LEADING.find((l) => l.value === o.leading)?.value ?? d.leading,
    justify: flag(o.justify, d.justify),
    chaptersOnRight: flag(o.chaptersOnRight, d.chaptersOnRight),
    runningHeads: flag(o.runningHeads, d.runningHeads),
    pictures: o.pictures === 'gray' ? 'gray' : d.pictures,
  }
}

const KEY = 'inkwell:export-print'

/** The print settings used last time. */
export function loadPrintOptions(): PrintOptions {
  try {
    return readPrintOptions(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return PRINT_DEFAULTS
  }
}

/** Remember the print settings for next time. */
export function savePrintOptions(options: PrintOptions) {
  try {
    localStorage.setItem(KEY, JSON.stringify(options))
  } catch {
    // storage unavailable
  }
}
