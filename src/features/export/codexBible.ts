/**
 * The codex as part of an export: a series bible on its own, or an appendix
 * after the book's chapters. Entries are grouped by kind (each kind a
 * back-matter chapter: "Characters", "Locations"…), sorted by name, with their
 * other names, summary, details and connections. Pure: a project in, chapters
 * out, so every writer (Word, PDF, EPUB, Markdown, text) prints it as it
 * prints the book.
 *
 * Details can change as the story goes on (features/codex/facts.ts), and an
 * appendix is read by readers, so they're shown as they start, as they stand
 * at the end, or with every change listed (for the writer's own bible).
 */
import { calendarOf, dateText } from '@/features/calendar/calendar'
import { kindInfo, kindPlural, kindsOf } from '@/domain/kinds'
import { linkKindInfo } from '@/domain/linkKinds'
import { linkAt, stepsOf } from '@/domain/linkSteps'
import { chapterLabel } from '@/domain/series'
import type { CodexEntry, CodexKind, Id, Project, Relationship } from '@/domain/types'
import { findAppearances } from '@/features/canvas/storyMap'
import { changesOf, entryAt } from '@/features/codex/facts'
import type { Block, Inline, Manuscript, ManuscriptChapter, NotePlacement } from './manuscript'

/** Where the codex goes in an export: left out, after the chapters, or on its own (a series bible). */
export type CodexPart = 'none' | 'appendix' | 'only'

/** How details that change over the story are shown: as they start, as they stand at the end, or with every change. */
export type FactsShown = 'start' | 'end' | 'all'

/** What goes into the codex part. */
export interface BibleOptions {
  /** Kinds to include; all of them when left out. */
  kinds?: CodexKind[]
  /** Details to leave out, by name (any case): "Secret". */
  leaveOut?: string[]
  facts: FactsShown
  /** The writer's notes on linked pairs go in too: for a bible of their own, never for readers. */
  pairNotes?: boolean
  /** Only entries mentioned in these chapters (an appendix to part of the book); every entry when left out. */
  chapterIds?: Id[]
  /** For `facts: 'end'`: the chapter whose end the details stand at; the book's last when left out. */
  endChapter?: Id
}

/** What the Export dialog asks about the codex part. */
export interface BibleChoice {
  /** Kinds to include; null for all. */
  kinds: CodexKind[] | null
  leaveOut: string[]
  facts: FactsShown
  /** An appendix holds only the entries that appear in the chosen chapters. */
  onlyAppearing: boolean
}

/**
 * Where the codex part starts: an appendix (read by readers) shows details
 * as they start, leaves out the ones that give the story away and holds only
 * the entries in the chosen chapters; a bible on its own (the writer's) has
 * everything, every change listed.
 */
export function defaultBibleChoice(part: CodexPart): BibleChoice {
  return part === 'appendix'
    ? { kinds: null, leaveOut: [...SPOILER_DETAILS], facts: 'start', onlyAppearing: true }
    : { kinds: null, leaveOut: [], facts: 'all', onlyAppearing: false }
}

/** The builder's options from the dialog's choice, for the chapters chosen (in book order). */
export function bibleOptionsOf(part: CodexPart, choice: BibleChoice, chosen: Id[]): BibleOptions {
  const appendix = part === 'appendix'
  return {
    ...(choice.kinds && { kinds: choice.kinds }),
    leaveOut: choice.leaveOut,
    facts: choice.facts,
    ...(!appendix && { pairNotes: true }),
    ...(appendix && choice.onlyAppearing && { chapterIds: chosen }),
    ...(appendix && chosen.length > 0 && { endChapter: chosen.at(-1) }),
  }
}

/** The details an appendix leaves out unless the writer keeps them: the ones that give a story away. */
export const SPOILER_DETAILS = ['Secret', 'Truth'] as const

const byName = (a: CodexEntry, b: CodexEntry) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.id.localeCompare(b.id)
const text = (t: string, style: Partial<Record<'bold' | 'italic', true>> = {}): Inline => ({ kind: 'text', text: t, ...style })

/** Text with its line breaks kept. */
function lines(t: string, style: Partial<Record<'bold' | 'italic', true>> = {}): Inline[] {
  return t.split('\n').flatMap((line, i): Inline[] => (i ? [{ kind: 'break' }, ...(line ? [text(line, style)] : [])] : line ? [text(line, style)] : []))
}

/** "A", "A and B", "A, B and C". */
function andList(items: string[]): string {
  return items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

/** The entries the codex part holds, in kind and name order. */
export function bibleEntries(project: Project, options: Pick<BibleOptions, 'kinds' | 'chapterIds'>): CodexEntry[] {
  const kinds = options.kinds ? new Set(options.kinds) : null
  const chapters = options.chapterIds ? new Set(options.chapterIds) : null
  const appearances = chapters ? findAppearances(project) : null
  return Object.values(project.codex)
    .filter((e) => e.name.trim() && (!kinds || kinds.has(e.kind)) && (!appearances || (appearances.byEntry[e.id] ?? []).some((c) => chapters!.has(c))))
    .sort(byName)
}

/** The details every included entry has between them (for the dialog's choice of what to leave out), in first-seen order. */
export function bibleDetails(project: Project, options: Pick<BibleOptions, 'kinds' | 'chapterIds'>): string[] {
  const seen = new Map<string, string>()
  for (const e of bibleEntries(project, options)) {
    if (e.born && calendarOf(project)) seen.set('born', 'Born')
    for (const [key, value] of Object.entries(e.fields)) if (key.trim() && value.trim() && !seen.has(key.toLowerCase())) seen.set(key.toLowerCase(), key)
  }
  return [...seen.values()]
}

/** One entry's blocks: its name, other names, summary, details and connections. */
function entryBlocks(project: Project, source: CodexEntry, options: BibleOptions, included: Map<Id, CodexEntry>, endAt: Id | null): Block[] {
  const leaveOut = new Set((options.leaveOut ?? []).map((d) => d.trim().toLowerCase()))
  const entry = options.facts === 'end' ? entryAt(source, project, endAt) : options.facts === 'start' ? entryAt(source, project, null) : source
  const out: Block[] = [{ kind: 'heading', level: 2, inlines: [text(entry.name.trim())] }]
  const aliases = entry.aliases.map((a) => a.trim()).filter(Boolean)
  if (aliases.length) out.push({ kind: 'paragraph', inlines: [text(`Also called ${andList(aliases)}`, { italic: true })] })
  for (const para of entry.summary.split(/\n\s*\n/)) if (para.trim()) out.push({ kind: 'paragraph', inlines: lines(para.trim()) })

  const calendar = calendarOf(project)
  if (calendar && entry.born && !leaveOut.has('born')) out.push({ kind: 'paragraph', inlines: [text('Born: ', { bold: true }), text(dateText(calendar, entry.born))] })

  const changes = options.facts === 'all' ? changesOf(source, project) : []
  for (const [key, value] of Object.entries(entry.fields)) {
    if (!key.trim() || leaveOut.has(key.trim().toLowerCase())) continue
    const later = changes.filter((c) => c.field === key && c.value.trim())
    if (!value.trim() && !later.length) continue
    out.push({ kind: 'paragraph', inlines: [text(`${key.trim()}: `, { bold: true }), ...lines(value.trim() || '—')] })
    if (later.length) {
      out.push({
        kind: 'list',
        ordered: false,
        items: later.map((c) => [{ kind: 'paragraph', inlines: [text(`From ${chapterLabel(project, c.chapterId) ?? 'a later chapter'}: `, { italic: true }), ...lines(c.value.trim())] }]),
      })
    }
  }

  // Connections to other entries in the bible (links to ones left out would name them anyway).
  const asOf = (r: Relationship) => (options.facts === 'end' ? linkAt(r, project, endAt) : options.facts === 'start' ? linkAt(r, project, null) : r)
  const says = (r: Relationship) => [r.kind ? linkKindInfo(project, r.kind).label : '', r.label.trim()].filter(Boolean).join(': ')
  const links = project.relationships
    .map(asOf)
    .filter((r) => (r.from === entry.id || r.to === entry.id) && r.from !== r.to)
    .map((r) => ({ r, other: included.get(r.from === entry.id ? r.to : r.from) }))
    .filter((l): l is { r: (typeof project.relationships)[number]; other: CodexEntry } => !!l.other)
    .sort((a, b) => byName(a.other, b.other))
  if (links.length) {
    // Each name once, with everything that links them.
    const named = [...new Set(links.map((l) => l.other))].map((other) => {
      const whats = links.flatMap(({ r, other: o }) => (o === other ? [says(r)] : [])).filter(Boolean)
      return `${other.name.trim()}${whats.length ? ` (${whats.join('; ')})` : ''}`
    })
    out.push({ kind: 'paragraph', inlines: [text('Connections: ', { bold: true }), text(named.join(', '))] })
    // How they change, with every change shown.
    const turns = options.facts === 'all' ? links.flatMap(({ r, other }) => stepsOf(r, project).map((step) => ({ other, step }))) : []
    if (turns.length) {
      out.push({
        kind: 'list',
        ordered: false,
        items: turns.map(({ other, step }) => [
          { kind: 'paragraph', inlines: [text(`${other.name.trim()}, from ${chapterLabel(project, step.chapterId) ?? 'a later chapter'}: `, { italic: true }), text(says({ ...step, from: '', to: '' }) || 'a plain link')] },
        ]),
      })
    }
    const noted = options.pairNotes ? links.filter(({ r }) => r.note?.trim()) : []
    if (noted.length) out.push({ kind: 'list', ordered: false, items: noted.map(({ r, other }) => [{ kind: 'paragraph', inlines: [text(`${other.name.trim()}: `, { italic: true }), ...lines(r.note!.trim())] }]) })
  }
  return out
}

/**
 * The codex part's chapters: one per kind that has entries, in the kinds'
 * own order (any kind the book no longer has last, as "Other").
 */
export function bibleChapters(project: Project, options: BibleOptions): ManuscriptChapter[] {
  const entries = bibleEntries(project, options)
  const included = new Map(entries.map((e) => [e.id, e]))
  const endAt = options.endChapter ?? project.chapterOrder.at(-1) ?? null
  const known = kindsOf(project)
  const groups = new Map<string, { title: string; entries: CodexEntry[] }>()
  for (const info of known) groups.set(info.id, { title: kindPlural(info), entries: [] })
  // Kinds the book no longer has read as "Other" (see kindInfo).
  const other = { title: kindInfo(project, 'kind_gone').label, entries: [] as CodexEntry[] }
  for (const e of entries) (groups.get(e.kind) ?? other).entries.push(e)
  return [...groups.values(), other]
    .filter((g) => g.entries.length)
    .map((g) => ({ title: g.title, blocks: g.entries.flatMap((e) => entryBlocks(project, e, options, included, endAt)), notes: [], backMatter: true }))
}

/** The series bible's title: the series' name (or the book's) and what it is. */
export function bibleTitle(project: Pick<Project, 'title' | 'series'>): string {
  const name = (project.series?.title || project.title).trim() || 'Untitled'
  return `${name}: ${project.series ? 'Series' : 'Story'} Bible`
}

/** A series bible on its own: the codex, with a title page of its own. */
export function bibleManuscript(project: Project, options: BibleOptions, notes: NotePlacement = 'foot'): Manuscript {
  return { title: bibleTitle(project), author: project.author, includeTitles: true, chapters: bibleChapters(project, options), wordCount: 0, notes }
}
