/**
 * Export presets: the Export dialog's settings (format, page layout, chapter
 * titles, notes, the codex) under a name, so a usual export is one choice.
 * Four come with Inkwell (a submission, an e-book, a print proof, a paperback); the
 * writer can save their own, kept on this computer (localStorage) for every
 * book. Which chapters to export and the EPUB cover aren't part of a preset.
 */
import { DOCX_FONTS, READING_COPY, STANDARD_MANUSCRIPT, placementFor, type DocxOptions } from './options'
import { defaultBibleChoice, type BibleChoice, type CodexPart, type FactsShown } from './codexBible'
import { EXPORT_FORMATS, type ExportFormatId } from './formats'
import type { NotePlacement } from './manuscript'
import { PLAIN_DESIGN, readBookDesign, type BookDesign } from './design/bookDesign'
import { PRINT_DEFAULTS, readPrintOptions, type PrintOptions } from './print/printOptions'

/** The Export dialog's settings a preset holds. */
export interface ExportSettings {
  format: ExportFormatId
  /** Page layout (Word and PDF). */
  docx: DocxOptions
  /** The printed book's size and setting. */
  print: PrintOptions
  /** How chapters look (a printed book and an e-book). */
  design: BookDesign
  includeTitles: boolean
  /** The pages before and after the story (a printed book and an e-book). */
  matter: boolean
  notes: NotePlacement
  codex: CodexPart
  /** What goes in the codex part (when there is one). */
  bible: BibleChoice
}

/** A named set of export settings. */
export interface ExportPreset {
  id: string
  name: string
  /** A sentence on what it's for (built-in ones). */
  description?: string
  settings: ExportSettings
  /** Comes with Inkwell (can't be deleted). */
  builtin?: true
}

const plain = (format: ExportFormatId, docx: DocxOptions): ExportSettings => ({
  format,
  docx,
  print: PRINT_DEFAULTS,
  design: PLAIN_DESIGN,
  includeTitles: true,
  matter: true,
  notes: 'foot',
  codex: 'none',
  bible: defaultBibleChoice('none'),
})

/** The presets that come with Inkwell, in the order they're offered. */
export const BUILTIN_PRESETS: readonly ExportPreset[] = [
  {
    id: 'submission',
    name: 'Submission',
    description: 'Standard manuscript format for agents and editors: Word, 12 pt Times, double spaced, a running header and the word count.',
    settings: plain('docx', STANDARD_MANUSCRIPT),
    builtin: true,
  },
  {
    id: 'ebook',
    name: 'E-book',
    description: 'EPUB with a table of contents and pop-up footnotes, for e-readers.',
    settings: plain('epub', READING_COPY),
    builtin: true,
  },
  {
    id: 'proof',
    name: 'Print proof',
    description: 'A PDF to print and mark up: single spaced, a header with the page number on every page.',
    settings: plain('pdf', { ...READING_COPY, lineSpacing: 1, header: true }),
    builtin: true,
  },
  {
    id: 'paperback',
    name: 'Paperback',
    description: 'The inside of a 5.5 × 8.5 in paperback, ready for Amazon KDP and other printers.',
    settings: plain('print', READING_COPY),
    builtin: true,
  },
]

/** Whether a format shows the book's design. */
export const hasDesign = (format: ExportFormatId) => format === 'print' || format === 'epub'

/** Whether two settings export the same way (the parts a format doesn't use don't count). */
export function sameSettings(a: ExportSettings, b: ExportSettings): boolean {
  if (a.format !== b.format || a.codex !== b.codex) return false
  const paged = a.format === 'docx' || a.format === 'pdf'
  if (paged && (Object.keys(a.docx) as (keyof DocxOptions)[]).some((k) => a.docx[k] !== b.docx[k])) return false
  if (a.format === 'print' && (Object.keys(a.print) as (keyof PrintOptions)[]).some((k) => a.print[k] !== b.print[k])) return false
  if (hasDesign(a.format) && (Object.keys(a.design) as (keyof BookDesign)[]).some((k) => a.design[k] !== b.design[k])) return false
  if (a.codex !== 'only') {
    if (a.includeTitles !== b.includeTitles) return false
    if (hasDesign(a.format) && a.matter !== b.matter) return false
    if (placementFor(a.format, a.notes) !== placementFor(b.format, b.notes)) return false
  }
  if (a.codex !== 'none') {
    const kinds = (c: BibleChoice) => (c.kinds ? [...c.kinds].sort().join() : null)
    const leaveOut = (c: BibleChoice) => [...new Set(c.leaveOut.map((d) => d.toLowerCase()))].sort().join()
    if (kinds(a.bible) !== kinds(b.bible) || leaveOut(a.bible) !== leaveOut(b.bible) || a.bible.facts !== b.bible.facts) return false
    if (a.codex === 'appendix' && a.bible.onlyAppearing !== b.bible.onlyAppearing) return false
  }
  return true
}

/** The preset the settings are, if any (built-in ones first). */
export function presetOf(settings: ExportSettings, presets: readonly ExportPreset[]): ExportPreset | null {
  return presets.find((p) => sameSettings(p.settings, settings)) ?? null
}

/** Why a name can't be used for a new preset, or null. Names are new among all presets (any case). */
export function presetNameProblem(name: string, presets: readonly ExportPreset[]): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Give the preset a name.'
  if (presets.some((p) => p.name.trim().toLowerCase() === trimmed.toLowerCase())) return `There’s already a preset called “${trimmed}”.`
  return null
}

/** A preset of the writer's own. */
export function newPreset(name: string, settings: ExportSettings): ExportPreset {
  return { id: `own_${crypto.randomUUID().slice(0, 8)}`, name: name.trim(), settings: structuredClone(settings) }
}

const PRESETS_KEY = 'inkwell:export-presets'
const FACTS: readonly FactsShown[] = ['start', 'end', 'all']
const PARTS: readonly CodexPart[] = ['none', 'appendix', 'only']

/** A stored preset, checked field by field (anything a newer or older version stored that isn't known is dropped). */
function readPreset(raw: unknown): ExportPreset | null {
  const p = raw as Partial<ExportPreset> | null
  const s = p?.settings as Partial<ExportSettings> | undefined
  if (!p || typeof p.id !== 'string' || typeof p.name !== 'string' || !p.name.trim() || !s) return null
  if (!EXPORT_FORMATS.some((f) => f.id === s.format)) return null
  const docx = { ...READING_COPY, ...s.docx }
  if (!['letter', 'a4'].includes(docx.pageSize)) docx.pageSize = READING_COPY.pageSize
  if (!DOCX_FONTS.includes(docx.font)) docx.font = READING_COPY.font
  if (![1, 1.5, 2].includes(docx.lineSpacing)) docx.lineSpacing = READING_COPY.lineSpacing
  docx.header = !!docx.header
  docx.wordCountOnTitle = !!docx.wordCountOnTitle
  docx.pictures = !!docx.pictures
  const codex = PARTS.includes(s.codex as CodexPart) ? (s.codex as CodexPart) : 'none'
  const b = (s.bible ?? {}) as Partial<BibleChoice>
  const bible: BibleChoice = {
    kinds: Array.isArray(b.kinds) ? b.kinds.filter((k) => typeof k === 'string') : null,
    leaveOut: Array.isArray(b.leaveOut) ? b.leaveOut.filter((d) => typeof d === 'string') : [],
    facts: FACTS.includes(b.facts as FactsShown) ? (b.facts as FactsShown) : defaultBibleChoice(codex).facts,
    onlyAppearing: typeof b.onlyAppearing === 'boolean' ? b.onlyAppearing : defaultBibleChoice(codex).onlyAppearing,
  }
  const notes = s.notes === 'chapter' || s.notes === 'book' ? s.notes : 'foot'
  return { id: p.id, name: p.name.trim(), settings: { format: s.format!, docx, print: readPrintOptions(s.print), design: readBookDesign(s.design), includeTitles: s.includeTitles !== false, matter: s.matter !== false, notes, codex, bible } }
}

/** The writer's own presets, in the order they were saved. */
export function loadOwnPresets(): ExportPreset[] {
  try {
    const saved = JSON.parse(localStorage.getItem(PRESETS_KEY) ?? '[]') as unknown
    return Array.isArray(saved) ? saved.map(readPreset).filter((p): p is ExportPreset => p !== null) : []
  } catch {
    return []
  }
}

/** Keep the writer's own presets. */
export function saveOwnPresets(presets: ExportPreset[]): void {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets.filter((p) => !p.builtin)))
  } catch {
    // storage unavailable
  }
}
