/**
 * Export settings beyond the manuscript itself: Word page layout and the
 * EPUB cover. Word settings are remembered between exports (localStorage);
 * the cover is kept for the session only.
 */

/** Page sizes offered for Word export. */
export type PageSize = 'letter' | 'a4'

/** Fonts offered for Word export. All ship with Windows and macOS. */
export const DOCX_FONTS = ['Times New Roman', 'Courier New', 'Garamond', 'Georgia', 'Cambria'] as const

/** A font from {@link DOCX_FONTS}. */
export type DocxFont = (typeof DOCX_FONTS)[number]

/** Word layout settings. */
export interface DocxOptions {
  pageSize: PageSize
  font: DocxFont
  /** Line spacing as a multiple: 1, 1.5 or 2. */
  lineSpacing: 1 | 1.5 | 2
  /** "Surname / TITLE / page" at the top right of every page but the first. */
  header: boolean
  /** "about 74,000 words" on the title page, as agents and editors expect. */
  wordCountOnTitle: boolean
}

/** An image for the EPUB cover. */
export interface CoverImage {
  name: string
  mime: 'image/jpeg' | 'image/png'
  bytes: Uint8Array
}

/** EPUB settings. */
export interface EpubOptions {
  cover?: CoverImage
}

/** Everything a writer may read besides the manuscript. */
export interface ExportOptions {
  docx: DocxOptions
  epub: EpubOptions
}

/** A comfortable reading copy: the defaults. */
export const READING_COPY: DocxOptions = {
  pageSize: 'letter',
  font: 'Times New Roman',
  lineSpacing: 1.5,
  header: false,
  wordCountOnTitle: false,
}

/**
 * Standard manuscript format, the usual layout for submissions: 12 pt Times,
 * double spaced, header on every page, word count on the title page.
 */
export const STANDARD_MANUSCRIPT: DocxOptions = {
  pageSize: 'letter',
  font: 'Times New Roman',
  lineSpacing: 2,
  header: true,
  wordCountOnTitle: true,
}

const STORAGE_KEY = 'inkwell:export-docx'

/** The Word settings used last time, or the reading-copy defaults. */
export function loadDocxOptions(): DocxOptions {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<DocxOptions> | null
    if (!saved) return READING_COPY
    const o = { ...READING_COPY, ...saved }
    // Ignore anything a newer or older version may have stored that we don't know.
    if (!['letter', 'a4'].includes(o.pageSize)) o.pageSize = READING_COPY.pageSize
    if (!DOCX_FONTS.includes(o.font)) o.font = READING_COPY.font
    if (![1, 1.5, 2].includes(o.lineSpacing)) o.lineSpacing = READING_COPY.lineSpacing
    return o
  } catch {
    return READING_COPY
  }
}

/** Remember the Word settings for next time. */
export function saveDocxOptions(options: DocxOptions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(options))
  } catch {
    // storage unavailable
  }
}

/**
 * A word count rounded the way manuscripts state it: to the nearest 100
 * under 10,000 words, otherwise to the nearest 1,000. Never rounds a non-empty
 * manuscript down to 0; an empty one stays 0 (writers then leave the line out).
 */
export function approximateWords(words: number): number {
  if (words <= 0) return 0
  const step = words < 10_000 ? 100 : 1000
  return Math.max(step, Math.round(words / step) * step)
}

/**
 * The running header text (Word and PDF) before the page number: "Surname / TITLE / ".
 * Long titles are cut to their first few words, as manuscript headers usually are.
 */
export function headerText(title: string, author: string): string {
  const surname = author.trim().split(/\s+/).pop() ?? ''
  const words = title.trim().toUpperCase().split(/\s+/)
  const short = words.length > 4 ? words.slice(0, 4).join(' ') : words.join(' ')
  return [surname, short].filter(Boolean).join(' / ') + ' / '
}

/** The image type of `bytes`, from its first bytes (not the file name). */
export function imageMime(bytes: Uint8Array): CoverImage['mime'] | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png'
  return null
}
