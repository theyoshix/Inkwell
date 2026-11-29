/**
 * The canvas as a map of the story: who and what appears in which chapter
 * (from mentions in the prose, never drawn by hand), the organized layout
 * (chapters along a spine in story order, each entry under the chapter it
 * appears in most), and the rings of relevance around a card in focus.
 * Pure, so it's tested without a canvas.
 */
import type { CodexKind, Id, Project } from '@/domain/types'
import { mentionCount } from '@/lib/text/mentions'
import { docToText } from '@/lib/text/words'

/** Who appears where. */
export interface Appearances {
  /** Entries mentioned in each chapter, most mentioned first. */
  byChapter: Record<Id, Id[]>
  /** Chapters each entry is mentioned in, in story order. */
  byEntry: Record<Id, Id[]>
  /** Mentions of an entry in a chapter: `counts[entryId][chapterId]`. */
  counts: Record<Id, Record<Id, number>>
}

/** Find every codex entry's mentions (name and aliases, whole words) in every chapter. */
export function findAppearances(project: Project): Appearances {
  const byChapter: Record<Id, Id[]> = {}
  const byEntry: Record<Id, Id[]> = {}
  const counts: Record<Id, Record<Id, number>> = {}
  const entries = Object.values(project.codex)
  for (const e of entries) {
    byEntry[e.id] = []
    counts[e.id] = {}
  }
  for (const chapterId of project.chapterOrder) {
    const chapter = project.chapters[chapterId]
    if (!chapter) continue
    const text = [chapter.title, chapter.synopsis, docToText(chapter.content)].join('\n')
    const here: [Id, number][] = []
    for (const e of entries) {
      const n = mentionCount([e.name, ...e.aliases], text)
      if (n > 0) {
        here.push([e.id, n])
        byEntry[e.id].push(chapterId)
        counts[e.id][chapterId] = n
      }
    }
    byChapter[chapterId] = here.sort((a, b) => b[1] - a[1]).map(([id]) => id)
  }
  return { byChapter, byEntry, counts }
}

/** Spacing of the organized layout, in canvas units. */
export const SPINE = { column: 280, entryTop: 190, entryRow: 76, wrapAfter: 7 } as const

const KIND_ORDER: CodexKind[] = ['character', 'location', 'item', 'faction', 'lore']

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
  const sorted = Object.values(project.codex).sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.name.localeCompare(b.name))
  for (const e of sorted) {
    const col = home(e.id)
    if (col === undefined) unplaced.push(e.id)
    else columns.set(col, [...(columns.get(col) ?? []), e.id])
  }
  for (const [col, ids] of columns) {
    ids.forEach((id, k) => {
      const wrap = Math.floor(k / SPINE.wrapAfter)
      pos[id] = { x: col * SPINE.column + wrap * (SPINE.column / 2), y: SPINE.entryTop + (k % SPINE.wrapAfter) * SPINE.entryRow }
    })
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
