/**
 * The canvas as a map of the story: who and what appears in which chapter
 * (from mentions in the prose, never drawn by hand), the organized layout
 * (chapters along a spine in story order, each entry under the chapter it
 * appears in most), and the rings of relevance around a card in focus.
 * Pure, so it's tested without a canvas.
 */
import type { CodexKind, Id, Project } from '@/domain/types'
import { chapterPovs } from '@/features/pov/pov'
import { mentionCount } from '@/lib/text/mentions'
import { docToText } from '@/lib/text/words'

/** Who appears where. */
export interface Appearances {
  /** Entries mentioned in each chapter, most mentioned first. */
  byChapter: Record<Id, Id[]>
  /** Chapters each entry is mentioned in, in story order. */
  byEntry: Record<Id, Id[]>
  /** Mentions of an entry in a chapter: `counts[entryId][chapterId]` (at least 1 for whoever it's seen through). */
  counts: Record<Id, Record<Id, number>>
}

/**
 * Mentions in one chapter, remembered per chapter object: one only changes
 * when it's edited, so typing re-reads just that chapter and the rest of the
 * book comes from here (a 100k-word book went from ~40 ms a pass to about one
 * chapter's worth). Counts are kept by name too, so typing in an entry (its
 * summary, a detail) reads nothing again, and renaming one looks only for it.
 */
const perChapter = new WeakMap<object, { codex: Project['codex']; here: [Id, number][]; byNames: Map<string, number> }>()

/** Entries mentioned in a chapter and how often, most mentioned first. */
function mentionsIn(chapter: Project['chapters'][Id], codex: Project['codex']): [Id, number][] {
  const known = perChapter.get(chapter)
  if (known?.codex === codex) return known.here
  let text: string | undefined
  const here: [Id, number][] = []
  const byNames = new Map<string, number>()
  for (const e of Object.values(codex)) {
    const names = [e.name, ...e.aliases]
    const key = names.join('\n')
    let n = known?.byNames.get(key)
    if (n === undefined) {
      text ??= [chapter.title, chapter.synopsis, docToText(chapter.content)].join('\n')
      n = mentionCount(names, text)
    }
    byNames.set(key, n)
    if (n > 0) here.push([e.id, n])
  }
  // Whoever it's seen through is there even if never named: an "I" says no name.
  for (const e of chapterPovs(chapter, codex)) if (!here.some(([id]) => id === e.id)) here.push([e.id, 1])
  here.sort((a, b) => b[1] - a[1])
  perChapter.set(chapter, { codex, here, byNames })
  return here
}

// The whole answer, for each version of the project (several views ask for it after each change).
const perProject = new WeakMap<Project, Appearances>()
// The last answer, and what it says.
let last: { says: string; answer: Appearances } | null = null

/**
 * Find every codex entry's mentions (name and aliases, whole words) in every
 * chapter, and whoever each chapter is seen through. An edit that changes nothing here (most don't) gets the very same
 * object as before it, so what's drawn from it isn't drawn again.
 */
export function findAppearances(project: Project): Appearances {
  const known = perProject.get(project)
  if (known) return known
  const byChapter: Record<Id, Id[]> = {}
  const byEntry: Record<Id, Id[]> = {}
  const counts: Record<Id, Record<Id, number>> = {}
  for (const e of Object.values(project.codex)) {
    byEntry[e.id] = []
    counts[e.id] = {}
  }
  for (const chapterId of project.chapterOrder) {
    const chapter = project.chapters[chapterId]
    if (!chapter) continue
    const here = mentionsIn(chapter, project.codex)
    for (const [entryId, n] of here) {
      byEntry[entryId].push(chapterId)
      counts[entryId][chapterId] = n
    }
    byChapter[chapterId] = here.map(([id]) => id)
  }
  const found = { byChapter, byEntry, counts }
  const says = JSON.stringify(found)
  if (says !== last?.says) last = { says, answer: found }
  perProject.set(project, last.answer)
  return last.answer
}

/** Spacing of the organized layout, in canvas units. */
export const SPINE = { column: 280, entryTop: 190, entryRow: 76, wrapAfter: 7 } as const

const KIND_ORDER: CodexKind[] = ['character', 'location', 'item', 'faction', 'lore']

/** Where a kind sorts: the built-in ones in order, then the book's own in theirs, then any it no longer has. */
function kindRank(project: Project, kind: CodexKind): number {
  const builtin = KIND_ORDER.indexOf(kind)
  if (builtin !== -1) return builtin
  const own = (project.kinds ?? []).findIndex((k) => k.id === kind)
  return KIND_ORDER.length + (own === -1 ? (project.kinds?.length ?? 0) : own)
}

/**
 * Where everything goes when the canvas is organized by chapter: chapters
 * left to right in story order along the spine; each entry under the chapter
 * it's mentioned in most (the earliest on a tie), people first, then places,
 * things, factions, lore; entries no chapter mentions yet in their own column
 * after the last chapter. `nudges` are the writer's adjustments to entries in
 * this layout (kept apart from the free layout), and win.
 */
export function organizedPositions(project: Project, apps: Appearances, nudges: Record<Id, { x: number; y: number }> = {}): Record<Id, { x: number; y: number }> {
  const pos: Record<Id, { x: number; y: number }> = {}
  const index = new Map(project.chapterOrder.map((id, i) => [id, i]))
  project.chapterOrder.forEach((id, i) => (pos[id] = { x: i * SPINE.column, y: 0 }))

  const home = (entryId: Id): number | undefined => {
    let best: Id | undefined
    for (const ch of apps.byEntry[entryId] ?? []) {
      if (best === undefined || (apps.counts[entryId][ch] ?? 0) > (apps.counts[entryId][best] ?? 0)) best = ch
    }
    return best === undefined ? undefined : index.get(best)
  }
  const columns = new Map<number, Id[]>()
  const unplaced: Id[] = []
  const sorted = Object.values(project.codex).sort((a, b) => kindRank(project, a.kind) - kindRank(project, b.kind) || a.name.localeCompare(b.name))
  for (const e of sorted) {
    const col = home(e.id)
    if (col === undefined) unplaced.push(e.id)
    else columns.set(col, [...(columns.get(col) ?? []), e.id])
  }
  // A chapter's entries stack straight down under it: wrapping sideways ran into the next chapter's column.
  for (const [col, ids] of columns) {
    ids.forEach((id, k) => (pos[id] = { x: col * SPINE.column, y: SPINE.entryTop + k * SPINE.entryRow }))
  }
  const after = project.chapterOrder.length
  unplaced.forEach((id, k) => {
    const wrap = Math.floor(k / SPINE.wrapAfter)
    pos[id] = { x: (after + wrap) * SPINE.column + 40, y: SPINE.entryTop + (k % SPINE.wrapAfter) * SPINE.entryRow }
  })
  for (const [id, p] of Object.entries(nudges)) if (project.codex[id]) pos[id] = p
  return pos
}

/** The rings of relevance around a card in focus. Everything else dims. */
export interface FocusRings {
  /** The card in focus and what it touches directly. */
  primary: Set<Id>
  /** One step further: shown softer. */
  secondary: Set<Id>
}

/**
 * What lights up when a card is in focus.
 * - A chapter: itself and everyone and everything in it; softer, what those
 *   entries are linked to.
 * - An entry: itself, the chapters it's in and what it's linked to; softer,
 *   the others who share those chapters with it.
 */
export function focusRings(focusId: Id, project: Project, apps: Appearances): FocusRings {
  const linked = (id: Id) => project.relationships.flatMap((r) => (r.from === id ? [r.to] : r.to === id ? [r.from] : []))
  const primary = new Set<Id>([focusId])
  const secondary = new Set<Id>()
  if (project.chapters[focusId]) {
    for (const e of apps.byChapter[focusId] ?? []) primary.add(e)
    for (const ch of linked(focusId)) primary.add(ch)
    for (const e of apps.byChapter[focusId] ?? []) for (const l of linked(e)) secondary.add(l)
  } else {
    for (const ch of apps.byEntry[focusId] ?? []) primary.add(ch)
    for (const l of linked(focusId)) primary.add(l)
    for (const ch of apps.byEntry[focusId] ?? []) for (const e of apps.byChapter[ch] ?? []) secondary.add(e)
  }
  for (const id of primary) secondary.delete(id)
  return { primary, secondary }
}
