/**
 * Narrowing the canvas: hide whole kinds of card (Filter), and find cards by
 * what's written on them (Find). Both are views only; the project never changes.
 */
import type { Edge } from '@xyflow/react'
import { create } from 'zustand'
import { kindsOf } from '@/domain/kinds'
import type { CodexKind, Id, Project } from '@/domain/types'
import type { CanvasNode } from './buildGraph'

/** A kind of card the filter can hide: chapters, notes, or one codex kind. */
export type CardType = 'chapter' | 'note' | CodexKind

/** Every card type in a book, in the order the filter menu lists them: chapters, each kind (its own ones too), notes. */
export function cardTypes(project: Pick<Project, 'kinds'>): CardType[] {
  return ['chapter', ...kindsOf(project).map((k) => k.id), 'note']
}

/** A node's card type, or null for a region (not a card: the filter leaves regions alone). */
export function cardTypeOf(node: CanvasNode): CardType | null {
  return node.type === 'codex' ? node.data.entry.kind : node.type === 'region' ? null : node.type
}

/**
 * The graph without hidden kinds of card, without lines to cards that aren't
 * drawn, and without links of hidden kinds (`hiddenLinks`: link kind ids, or
 * `PLAIN_LINK`, matched against each link's `data.linkKind`).
 */
export function filterGraph(
  graph: { nodes: CanvasNode[]; edges: Edge[] },
  hidden: ReadonlySet<CardType>,
  hiddenLinks: ReadonlySet<string> = new Set(),
): { nodes: CanvasNode[]; edges: Edge[] } {
  if (hidden.size === 0 && hiddenLinks.size === 0) return graph
  const nodes = graph.nodes.filter((n) => {
    const type = cardTypeOf(n)
    return type === null || !hidden.has(type)
  })
  const shown = new Set(nodes.map((n) => n.id))
  const linkShown = (e: Edge) => !hiddenLinks.has((e.data as { linkKind?: string } | undefined)?.linkKind ?? '')
  return { nodes, edges: graph.edges.filter((e) => shown.has(e.source) && shown.has(e.target) && linkShown(e)) }
}

/** The text a card can be found by: names and aliases, titles, summaries and synopses, field values, a note's words. */
function searchableText(project: Project, id: Id): string {
  const note = project.notes?.[id]
  if (note) return note.text
  const chapter = project.chapters[id]
  if (chapter) return [chapter.title, chapter.synopsis].join('\n')
  const entry = project.codex[id]
  if (!entry) return ''
  return [entry.name, ...entry.aliases, entry.summary, ...Object.values(entry.fields), ...(entry.changes ?? []).map((c) => c.value)].join('\n')
}

/**
 * Cards whose text contains every word of `query` (any case, any order), in
 * reading order: chapters in story order, then entries by name, then notes. Names matching
 * come before cards that only mention the words.
 */
export function findCards(project: Project, query: string, among?: ReadonlySet<Id>): Id[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const ids = [
    ...project.chapterOrder,
    ...Object.values(project.codex).sort((a, b) => a.name.localeCompare(b.name)).map((e) => e.id),
    ...Object.keys(project.notes ?? {}),
  ].filter((id) => !among || among.has(id))
  const titleOf = (id: Id) => (project.chapters[id]?.title ?? project.codex[id]?.name ?? '').toLowerCase()
  const hits = ids.filter((id) => {
    const text = searchableText(project, id).toLowerCase()
    return words.every((w) => text.includes(w))
  })
  const byTitle = hits.filter((id) => words.every((w) => titleOf(id).includes(w)))
  return [...byTitle, ...hits.filter((id) => !byTitle.includes(id))]
}

interface CanvasFilterState {
  /** Kinds of card not drawn. */
  hidden: CardType[]
  /** Show or hide a kind of card. */
  toggle: (type: CardType) => void
  /** Kinds of link not drawn (link kind ids, or `PLAIN_LINK`). */
  hiddenLinks: string[]
  /** Show or hide a kind of link. */
  toggleLink: (kind: string) => void
  /** The saved view last gone to or saved this session (its Update, Rename and Delete are offered). */
  viewId: string | null
  /** Show exactly these: hidden kinds of card and of link (a saved view). */
  setFilter: (hidden: CardType[], hiddenLinks: string[]) => void
  /** Draw every kind of card and link again. */
  showAll: () => void
  /** Whether the canvas Find box is open. */
  findOpen: boolean
  /** Open (or focus) the Find box. Bumps `findFocus` so an open box takes the keyboard again. */
  openFind: () => void
  closeFind: () => void
  /** Increments on each `openFind`, so the box knows to take focus. */
  findFocus: number
}

/** What the canvas shows: hidden kinds of card and link, and the Find box. Kept for the session, not saved with the project. */
export const useCanvasFilterStore = create<CanvasFilterState>()((set) => ({
  hidden: [],
  toggle: (type) => set((s) => ({ hidden: s.hidden.includes(type) ? s.hidden.filter((t) => t !== type) : [...s.hidden, type] })),
  hiddenLinks: [],
  toggleLink: (kind) => set((s) => ({ hiddenLinks: s.hiddenLinks.includes(kind) ? s.hiddenLinks.filter((k) => k !== kind) : [...s.hiddenLinks, kind] })),
  viewId: null,
  setFilter: (hidden, hiddenLinks) => set({ hidden: [...hidden], hiddenLinks: [...hiddenLinks] }),
  showAll: () => set({ hidden: [], hiddenLinks: [] }),
  findOpen: false,
  openFind: () => set((s) => ({ findOpen: true, findFocus: s.findFocus + 1 })),
  closeFind: () => set({ findOpen: false }),
  findFocus: 0,
}))
