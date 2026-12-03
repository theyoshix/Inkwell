/**
 * The chapter overview bar's marks, worked out from the document without
 * any layout: scene breaks, comments, proofreading issues, search hits and
 * where one chosen codex entry is named. The bar (OverviewBar.tsx) places
 * them by where they land on the page.
 */
import type { Node as PMNode } from '@tiptap/pm/model'
import type { CodexEntry } from '@/domain/types'
import { createNameMatcher } from '@/features/ai/references'
import type { ProseComment } from '@/features/comments/comments'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import type { FindMatch } from '@/features/editor/find/findExtension'
import type { ProofIssue } from '@/features/proofread/proofreadExtension'

/** What a mark on the bar stands for. `current` is the search hit the find bar is on. */
export type OverviewKind = 'scene' | 'comment' | 'issue' | 'match' | 'current' | 'name'

/** One mark: what it is, where it is in the document and its tooltip. */
export interface OverviewMark {
  kind: OverviewKind
  from: number
  to: number
  label: string
}

/** What the bar shows besides scene breaks; each part is optional. */
export interface OverviewSources {
  comments?: ProseComment[]
  issues?: ProofIssue[]
  matches?: FindMatch[]
  /** Index into `matches` of the current hit, or -1. */
  current?: number
  /** The entry whose appearances are shown. */
  entry?: Pick<CodexEntry, 'id' | 'kind' | 'name' | 'aliases'> | null
}

/** Longest bit of a comment or issue kept for the tooltip. */
const TIP_MAX = 80
const short = (text: string) => (text.length > TIP_MAX ? `${text.slice(0, TIP_MAX - 1).trimEnd()}…` : text)

/** Where an entry's name or aliases appear in the document. */
export function nameRanges(doc: PMNode, entry: Pick<CodexEntry, 'id' | 'kind' | 'name' | 'aliases'>): { from: number; to: number }[] {
  const match = createNameMatcher([{ id: entry.id, kind: entry.kind, names: [entry.name, ...entry.aliases] }])
  const ranges: { from: number; to: number }[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    // Leaf inline nodes (notes) count as one character, so offsets line up with positions.
    const text = node.textBetween(0, node.content.size, undefined, '￼')
    for (const m of match(text)) ranges.push({ from: pos + 1 + m.from, to: pos + 1 + m.to })
    return false
  })
  return ranges
}

/** Every mark for the bar, in document order. */
export function overviewMarks(doc: PMNode, sources: OverviewSources = {}): OverviewMark[] {
  const marks: OverviewMark[] = []
  let scene = 1
  doc.descendants((node, pos) => {
    if (node.type.name === SCENE_BREAK) marks.push({ kind: 'scene', from: pos, to: pos + node.nodeSize, label: `Scene ${++scene} starts` })
    return !node.isTextblock
  })
  for (const c of sources.comments ?? []) marks.push({ kind: 'comment', from: c.from, to: c.to, label: c.text ? `Comment: ${short(c.text)}` : 'Comment' })
  for (const i of sources.issues ?? []) marks.push({ kind: 'issue', from: i.from, to: i.to, label: short(i.message) })
  ;(sources.matches ?? []).forEach((m, n) =>
    marks.push({ kind: n === sources.current ? 'current' : 'match', from: m.from, to: m.to, label: `Search hit ${n + 1} of ${sources.matches!.length}` }),
  )
  if (sources.entry) for (const r of nameRanges(doc, sources.entry)) marks.push({ kind: 'name', ...r, label: sources.entry.name })
  return marks.sort((a, b) => a.from - b.from)
}

/** A mark placed on the bar, `y` pixels from its top. */
export interface PlacedMark extends OverviewMark {
  y: number
}

/** The bar's lanes, left to right: names, comments and issues, search hits. Scene breaks span them all (null). */
export type Lane = 0 | 1 | 2

/** Which lane a kind of mark is drawn in (overview.css draws them 4px wide from 2, 6 and 10px). */
export const laneOf = (kind: OverviewKind): Lane | null =>
  kind === 'scene' ? null : kind === 'name' ? 0 : kind === 'comment' || kind === 'issue' ? 1 : 2

/** The lane under a point `x` pixels from the bar's left edge. */
export const laneAt = (x: number): Lane => (x < 6 ? 0 : x < 10 ? 1 : 2)

/**
 * The mark a click at (`lane`, `y`) means: the nearest within `hit` pixels
 * in that lane (or a scene break), else the nearest in any lane; null if
 * none is that close.
 */
export function markAt(marks: PlacedMark[], lane: Lane, y: number, hit: number): PlacedMark | null {
  const nearest = (list: PlacedMark[]) =>
    list.reduce<PlacedMark | null>((best, m) => (Math.abs(m.y - y) <= hit && (!best || Math.abs(m.y - y) < Math.abs(best.y - y)) ? m : best), null)
  return nearest(marks.filter((m) => laneOf(m.kind) === lane || laneOf(m.kind) === null)) ?? nearest(marks)
}

/**
 * Drop marks that would sit on top of one of the same kind (within `gap`
 * pixels), keeping the first: a chapter naming someone forty times shouldn't
 * draw forty overlapping ticks. Expects marks sorted by `y`.
 */
export function thinMarks(marks: PlacedMark[], gap = 3): PlacedMark[] {
  const last = new Map<OverviewKind, number>()
  return marks.filter((m) => {
    const prev = last.get(m.kind)
    if (prev !== undefined && m.y - prev < gap) return false
    last.set(m.kind, m.y)
    return true
  })
}
