/**
 * The typefaces a printed book can be set in, and setting text in them:
 * which file of a typeface has each character (they come split by alphabet),
 * and the glyphs, kerning and ligatures of each word. All are under
 * the SIL Open Font License, which allows embedding them in a book.
 */
import type { BookFontId } from './printOptions'
import { readWoff, type TrueType } from './truetype'

const CODE_FONT = 'jetbrains-mono'
/** The engraved face some designs set titles in. It has one weight and no italic. */
const DISPLAY_FONT = 'marcellus'
type Family = BookFontId | typeof CODE_FONT | typeof DISPLAY_FONT

/** The files a typeface is split into, the ones most books need first, and whose rules each follows. */
const SUBSETS: readonly [string, string][] = [['latin', 'latn'], ['latin-ext', 'latn'], ['cyrillic', 'cyrl'], ['greek', 'grek'], ['cyrillic-ext', 'cyrl'], ['greek-ext', 'grek'], ['vietnamese', 'latn']]

/** Gets one of the app's font files by name ("literata-latin-400-normal"), or null when there isn't one. */
export type FontFiles = (family: string, name: string) => Promise<Uint8Array | null>

const urls = import.meta.glob<string>('/node_modules/@fontsource/{eb-garamond,literata,atkinson-hyperlegible,jetbrains-mono,marcellus}/files/*-{400,700}-{normal,italic}.woff', { query: '?url&no-inline', import: 'default' })

/** The font files that ship with the app. */
export const appFontFiles: FontFiles = async (family, name) => {
  const load = urls[`/node_modules/@fontsource/${family}/files/${name}.woff`]
  if (!load) return null
  const res = await fetch(await load())
  if (!res.ok) throw new Error(`Couldn't read the font ${name}`)
  return new Uint8Array(await res.arrayBuffer())
}

/** A style text can be in. */
export interface FaceStyle {
  bold?: boolean
  italic?: boolean
  mono?: boolean
  display?: boolean
  /** Extra space after every letter, as a share of the font size. */
  track?: number
}

/** One font file in use. */
export interface Face {
  /** Its name in the PDF ("EBGaramond-BoldItalic"). */
  name: string
  font: TrueType
}

/** One glyph to draw: from which file, the text it stands for, and its width with kerning, as a share of the font size. */
export interface SetGlyph {
  face: Face
  glyph: number
  text: string
  /** The glyph's own width. */
  width: number
  /** Space added after it (kerning). */
  after: number
}

const PDF_NAME: Record<Family, string> = { 'eb-garamond': 'EBGaramond', literata: 'Literata', 'atkinson-hyperlegible': 'AtkinsonHyperlegible', [CODE_FONT]: 'JetBrainsMono', [DISPLAY_FONT]: 'Marcellus' }

/** Drawn as something else, or not at all: spaces of other widths, and marks that only guide line breaks. */
const STAND_INS: Record<string, string> = { '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '\u2002': ' ', '\u2003': ' ', '\t': ' ', '\u2011': '-', '\u2010': '-', '\u200b': '', '\u200d': '', '\u00ad': '', '\ufeff': '', '\ufffc': '' }

/** The faces of a book, ready to set any of its text. */
export interface TypeSetter {
  /** A word (or any text) as glyphs, kerned. */
  set: (text: string, style: FaceStyle) => readonly SetGlyph[]
  /** Its width, as a share of the font size. */
  width: (text: string, style: FaceStyle) => number
  /** How tall its capitals are, as a share of the font size. */
  capHeight: (style: FaceStyle) => number
  /** Characters no face could draw: they come out as "?". */
  missing: Set<string>
}

/** Which faces a style is set in. */
const key = (s: FaceStyle) => (s.display ? 'd' : '') + `${s.mono ? 'm' : ''}${s.bold ? 'b' : ''}${s.italic ? 'i' : ''}`

/**
 * Load the faces a text needs: the chosen typeface in each style used, more
 * of its alphabets where the text has them, and Literata (which knows the
 * most) for characters the typeface lacks.
 */
export async function typeSetter(font: BookFontId, texts: Iterable<{ text: string; style: FaceStyle }>, files: FontFiles = appFontFiles): Promise<TypeSetter> {
  const needed = new Map<string, { style: FaceStyle; chars: Set<string> }>()
  for (const { text, style } of texts) {
    let entry = needed.get(key(style))
    if (!entry) needed.set(key(style), (entry = { style, chars: new Set([' ', '?', '-', 'H']) }))
    for (const ch of text) for (const c of STAND_INS[ch] ?? ch) entry.chars.add(c)
  }

  const loaded = new Map<string, Promise<Face | null>>()
  const load = (family: Family, subset: string, script: string, asked: FaceStyle) => {
    const style = family === DISPLAY_FONT ? {} : asked
    const name = `${family}-${subset}-${style.bold ? 700 : 400}-${style.italic ? 'italic' : 'normal'}`
    let face = loaded.get(name)
    if (!face) {
      face = files(family, name).then((bytes) => bytes && { name: `${PDF_NAME[family]}-${style.bold ? 'Bold' : ''}${style.italic ? 'Italic' : ''}${style.bold || style.italic ? '' : 'Regular'}`, font: readWoff(bytes, script) })
      loaded.set(name, face)
    }
    return face
  }

  const missing = new Set<string>()
  const faces = new Map<string, Map<string, Face>>()
  for (const [k, { style, chars }] of needed) {
    const forChar = new Map<string, Face>()
    const families: Family[] = [...new Set<Family>([...(style.mono ? [CODE_FONT] as const : style.display ? [DISPLAY_FONT] as const : []), font, 'literata'])]
    let left = [...chars]
    for (const family of families)
      for (const [subset, script] of SUBSETS) {
        if (!left.length) break
        const face = await load(family, subset, script, style)
        if (!face) continue
        left = left.filter((c) => {
          const has = face.font.glyph(c.codePointAt(0)!) !== undefined
          if (has) forChar.set(c, face)
          return !has
        })
      }
    left.forEach((c) => missing.add(c))
    faces.set(k, forChar)
  }

  const cache = new Map<string, readonly SetGlyph[]>()
  const set = (text: string, style: FaceStyle): readonly SetGlyph[] => {
    const id = `${key(style)}${style.track ?? ''}|${text}`
    const known = cache.get(id)
    if (known) return known
    const forChar = faces.get(key(style))
    const out: SetGlyph[] = []
    const track = style.track ?? 0
    // Glyphs of one face at a time: kerning and ligatures only work within a file.
    let run = null as { face: Face; glyphs: number[]; chars: string[] } | null
    const flush = () => {
      if (!run) return
      const { face, glyphs, chars } = run
      const { font: f } = face
      for (let i = 0; i < glyphs.length; ) {
        const lig = style.mono || track ? null : f.ligature(glyphs, i)
        const count = lig?.count ?? 1
        const glyph = lig?.glyph ?? glyphs[i]
        out.push({ face, glyph, text: chars.slice(i, i + count).join(''), width: f.advance(glyph) / f.unitsPerEm, after: track })
        const before = out[out.length - 2]
        if (i > 0 && before && !style.mono) before.after += f.kern(before.glyph, glyph) / f.unitsPerEm
        i += count
      }
      run = null
    }
    for (const ch of text)
      for (const c of STAND_INS[ch] ?? ch) {
        const shown = forChar?.has(c) ? c : '?'
        const face = forChar?.get(shown)
        if (!face) continue
        if (run?.face !== face) {
          flush()
          run = { face, glyphs: [], chars: [] }
        }
        run.glyphs.push(face.font.glyph(shown.codePointAt(0)!)!)
        run.chars.push(c)
      }
    flush()
    cache.set(id, out)
    return out
  }
  const capHeight = (style: FaceStyle) => {
    const font = faces.get(key(style))?.get('H')?.font
    return font ? font.capHeight / font.unitsPerEm : 0.65
  }
  return { set, missing, capHeight, width: (text, style) => set(text, style).reduce((n, g) => n + g.width + g.after, 0) }
}
