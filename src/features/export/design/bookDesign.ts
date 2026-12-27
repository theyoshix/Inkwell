/**
 * How a book's chapters look, in print and as an e-book: a style (how titles
 * and first lines are set), whether chapters are numbered and open with a
 * drop cap, and the ornament at scene breaks. Picking a style brings its own
 * choices for the rest, each of which can then be changed. Remembered
 * between exports (localStorage).
 */
import { ORNAMENTS, type OrnamentId } from './ornaments'

/** A chapter style. */
export type ChapterStyleId = 'plain' | 'classic' | 'modern' | 'quiet' | 'storybook'

/** How a line of a chapter's heading is set. */
export interface HeadingType {
  /** Size in print, in points. */
  size: number
  bold?: boolean
  italic?: boolean
  /** In capitals, spaced out. */
  caps?: boolean
  /** In an engraved face (Marcellus) rather than the book's own. */
  display?: boolean
}

/** What a style looks like. */
export interface ChapterStyle {
  id: ChapterStyleId
  label: string
  about: string
  align: 'center' | 'left'
  title: HeadingType
  number: HeadingType & { roman?: boolean }
  /** An ornament under the title. */
  under?: OrnamentId
  /** The first few words of a chapter are in small capitals. */
  leadIn: boolean
  /** What picking the style sets. */
  brings: Pick<BookDesign, 'numbers' | 'dropCaps' | 'ornament'>
}

/** The choices made for a book. */
export interface BookDesign {
  style: ChapterStyleId
  /** A number over each chapter's title (not over a prologue, or a title that has one). */
  numbers: boolean
  dropCaps: boolean
  /** At scene breaks. */
  ornament: OrnamentId
}

/** The styles, in the order they're offered. */
export const CHAPTER_STYLES: readonly ChapterStyle[] = [
  {
    id: 'plain', label: 'Plain', about: 'A centred title and nothing else.', align: 'center',
    title: { size: 16 }, number: { size: 13 }, leadIn: false, brings: { numbers: false, dropCaps: false, ornament: 'asterisks' },
  },
  {
    id: 'classic', label: 'Classic', about: 'Spaced capitals under a Roman numeral, a drop cap, and leaves between scenes.', align: 'center',
    title: { size: 15, caps: true }, number: { size: 14, roman: true }, leadIn: true, brings: { numbers: true, dropCaps: true, ornament: 'leaves' },
  },
  {
    id: 'modern', label: 'Modern', about: 'Everything to the left, under a large number.', align: 'left',
    title: { size: 18, bold: true }, number: { size: 36 }, leadIn: true, brings: { numbers: true, dropCaps: false, ornament: 'dots' },
  },
  {
    id: 'quiet', label: 'Quiet', about: 'An italic title over a fine line.', align: 'center',
    title: { size: 20, italic: true }, number: { size: 12 }, under: 'rule', leadIn: false, brings: { numbers: false, dropCaps: false, ornament: 'diamonds' },
  },
  {
    id: 'storybook', label: 'Storybook', about: 'Engraved letters, a flourish under the title and a star between scenes.', align: 'center',
    title: { size: 21, display: true }, number: { size: 15, roman: true, display: true }, under: 'flourish', leadIn: false, brings: { numbers: true, dropCaps: true, ornament: 'star' },
  },
]

/** A style by id. */
export const chapterStyle = (id: ChapterStyleId): ChapterStyle => CHAPTER_STYLES.find((s) => s.id === id)!

/** A style with everything it brings. */
export const designOf = (style: ChapterStyleId): BookDesign => ({ style, ...chapterStyle(style).brings })

/** The plain style: what's used until another is chosen. */
export const PLAIN_DESIGN: BookDesign = designOf('plain')

/** A number in Roman numerals (1 to 3999). */
export function roman(n: number): string {
  const steps: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = ''
  let left = n
  for (const [value, letters] of steps)
    while (left >= value) {
      out += letters
      left -= value
    }
  return out
}

/** Chapters that stand outside the count. */
const UNCOUNTED = /^(prolog(ue|o)?|epilog(ue|o)?|prólogo|epílogo|interlude|intermission|foreword|preface|introduction|afterword|acknowledge?ments|about the author)(?!\p{L})/iu
/** Titles that already say which chapter it is: "Chapter One: Ash", "Kapitel 3", "12. Ash", "IV". */
const NUMBERED = /^((chapter|kapitel|kapittel|chapitre|capítulo|capitolo|hoofdstuk|rozdział|глава)(?!\p{L})|\d{1,3}\s*([.:)–—-]|$)|(?=[ivx])x{0,3}(ix|iv|v?i{0,3})\.?$)/iu

/** Whether a chapter counts when chapters are numbered (a prologue doesn't). */
export const isCounted = (title: string) => !UNCOUNTED.test(title.trim())

/** The number to put over a chapter's title, or null for none. */
export function numberOver(chapter: { title: string; number?: number; backMatter?: boolean }, design: BookDesign): string | null {
  if (!design.numbers || !chapter.number || chapter.backMatter || NUMBERED.test(chapter.title.trim())) return null
  return chapterStyle(design.style).number.roman ? roman(chapter.number) : String(chapter.number)
}

/** A design read back, field by field: anything unknown is as its style has it. */
export function readBookDesign(raw: unknown): BookDesign {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<BookDesign>
  const usual = designOf(CHAPTER_STYLES.find((s) => s.id === o.style)?.id ?? 'plain')
  return {
    style: usual.style,
    numbers: typeof o.numbers === 'boolean' ? o.numbers : usual.numbers,
    dropCaps: typeof o.dropCaps === 'boolean' ? o.dropCaps : usual.dropCaps,
    ornament: ORNAMENTS.find((x) => x.id === o.ornament)?.id ?? usual.ornament,
  }
}

const KEY = 'inkwell:export-design'

/** The design used last time. */
export function loadBookDesign(): BookDesign {
  try {
    return readBookDesign(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return PLAIN_DESIGN
  }
}

/** Remember the design for next time. */
export function saveBookDesign(design: BookDesign) {
  try {
    localStorage.setItem(KEY, JSON.stringify(design))
  } catch {
    // storage unavailable
  }
}
