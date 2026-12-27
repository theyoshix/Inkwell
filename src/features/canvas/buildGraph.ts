import type { Edge, Node } from '@xyflow/react'
import type { CSSProperties } from 'react'
import type { CanvasNote, CanvasRegion, CardSide, Chapter, CodexEntry, CodexKind, Id, Project } from '@/domain/types'
import { linkInfo, PLAIN_LINK } from '@/domain/linkKinds'
import { linkAt, stagesAround } from '@/domain/linkSteps'
import { sinceWords, stageWords } from '@/features/codex/linkTime'
import { chapterPovs } from '@/features/pov/pov'
import { cardLabel } from './cardLabels'
import { linkStyleVars } from './linkStyle'
import { focusRings, organizedPositions, type Appearances } from './storyMap'

/** Who appears in a chapter, for its card. */
export interface CastMember {
  id: Id
  name: string
  kind: CodexKind
  /** Their picture (a data URL), if they have one. */
  image?: string
}
/** Canvas node for a chapter card; `index` is its position in the manuscript, `povs` the names it's seen through. */
export type ChapterNode = Node<{ chapter: Chapter; index: number; cast: CastMember[]; povs?: string[]; image?: string }, 'chapter'>
/** Canvas node for a codex card; `chapters` is how many chapters mention it. */
export type CodexNode = Node<{ entry: CodexEntry; chapters: number; image?: string }, 'codex'>
/** Canvas node for a free note. */
export type NoteNode = Node<{ note: CanvasNote }, 'note'>
/** Canvas node for a region: a named area drawn behind the cards. */
export type RegionNode = Node<{ region: CanvasRegion }, 'region'>
/** Anything on the workspace canvas: a card, or a region behind cards. */
export type CanvasNode = ChapterNode | CodexNode | NoteNode | RegionNode

const COLUMN = 260
/** Chapters start in rows of this many, so a long book stays a page rather than one endless line. */
const CHAPTERS_A_ROW = 8
const CHAPTER_ROW = 230

/**
 * Where a chapter starts, until the writer moves it. The last row sits just
 * over the codex and earlier ones above it, so a growing book never runs into
 * the entries placed underneath.
 */
function chapterStart(index: number, count: number): { x: number; y: number } {
  const row = Math.floor(index / CHAPTERS_A_ROW)
  const last = Math.floor((count - 1) / CHAPTERS_A_ROW)
  return { x: (index % CHAPTERS_A_ROW) * COLUMN, y: (row - last) * CHAPTER_ROW }
}
/** The rows new entries start in, one per kind: the built-in ones, then the book's own in their order. */
const BUILTIN_ROWS: CodexKind[] = ['character', 'item', 'location', 'faction', 'lore']
const kindRows = (project: Project): CodexKind[] => [...BUILTIN_ROWS, ...(project.kinds ?? []).map((k) => k.id)]

/** How the skin wants the graph drawn. */
export interface GraphOptions {
  /** The chapter links are shown as of (null or left out: the start of the book). */
  asOf?: Id | null
  /** `constellation`: links glow like a star chart's lines (styling only; every link curves). */
  relationshipStyle?: 'curve' | 'constellation'
  /** Who appears where (from mentions). Without it, cards show no cast and no counts. */
  appearances?: Appearances
  /** The card in focus: it and what it touches stay bright, one step further softer, the rest dims. */
  focusId?: Id | null
}

const NO_APPEARANCES: Appearances = { byChapter: {}, byEntry: {}, counts: {} }

/** Rough card sizes (canvas units), for picking the sides two cards face each other on and finding room for a new one. */
export const CARD_SIZE = { chapter: { w: 240, h: 120 }, codex: { w: 200, h: 46 }, note: { w: 220, h: 90 } } as const

/**
 * The sides two cards face each other on: whichever axis separates their
 * centers more. Used for lines with no sides of their own.
 */
export function facingSides(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): { fromSide: CardSide; toSide: CardSide } {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2)
  const dy = b.y + b.h / 2 - (a.y + a.h / 2)
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? { fromSide: 'right', toSide: 'left' } : { fromSide: 'left', toSide: 'right' }
  return dy >= 0 ? { fromSide: 'bottom', toSide: 'top' } : { fromSide: 'top', toSide: 'bottom' }
}

/**
 * Turn the project into canvas nodes and edges.
 *
 * Free layout: cards sit where the writer put them; cards without a saved
 * position get a default (chapters in rows along the top in manuscript order, codex
 * entries in one row per kind underneath). Organized (`canvas.organized`):
 * the chapter spine from storyMap, with the writer's organized nudges.
 *
 * With a card in focus, lines not touching what's lit dim, and "appears in"
 * lines join the focused card to its chapters or entries. (Cards learn their
 * own focus level through context: see cardFocus.ts.)
 */
export function buildGraph(project: Project, options: GraphOptions = {}): { nodes: CanvasNode[]; edges: Edge[] } {
  const constellation = options.relationshipStyle === 'constellation'
  const apps = options.appearances ?? NO_APPEARANCES
  const organized = project.canvas.organized ? organizedPositions(project, apps, project.canvas.organizedPositions) : null
  const saved = organized ?? project.canvas.positions
  const imageOf = (id: Id | undefined) => (id ? project.images?.[id] : undefined)
  const focus = options.focusId && (project.chapters[options.focusId] || project.codex[options.focusId]) ? focusRings(options.focusId, project, apps) : null

  const chapterNodes: ChapterNode[] = project.chapterOrder.map((id, index) => ({
    id,
    type: 'chapter',
    position: saved[id] ?? chapterStart(index, project.chapterOrder.length),
    // Organized, chapters are fixed on the spine in story order (reorder them in the binder).
    draggable: !organized,
    data: {
      chapter: project.chapters[id],
      index,
      cast: (apps.byChapter[id] ?? []).flatMap((e) => {
        const entry = project.codex[e]
        return entry ? [{ id: e, name: entry.name, kind: entry.kind, image: imageOf(entry.image) }] : []
      }),
      povs: chapterPovs(project.chapters[id], project.codex).map((e) => e.name.trim() || 'Unnamed'),
      image: imageOf(project.chapters[id].image),
    },
  }))

  const rows = kindRows(project)
  const perKind = new Map<CodexKind, number>()
  const codexNodes: CodexNode[] = Object.values(project.codex).map((entry) => {
    const col = perKind.get(entry.kind) ?? 0
    perKind.set(entry.kind, col + 1)
    // A kind the book no longer has goes in the last row.
    const found = rows.indexOf(entry.kind)
    const row = found === -1 ? rows.length - 1 : found
    return {
      id: entry.id,
      type: 'codex',
      position: saved[entry.id] ?? { x: col * COLUMN, y: 240 + row * 150 },
      data: { entry, chapters: apps.byEntry[entry.id]?.length ?? 0, image: imageOf(entry.image) },
    }
  })

  // Notes keep their own place in both layouts (Storyline doesn't arrange them).
  const noteNodes: NoteNode[] = Object.values(project.notes ?? {}).map((note, i) => ({
    id: note.id,
    type: 'note',
    position: (organized && project.canvas.organizedPositions?.[note.id]) || project.canvas.positions[note.id] || { x: i * COLUMN, y: 240 + rows.length * 150 },
    data: { note },
  }))

  // Regions describe the free layout, so Storyline (which moves everything) leaves them out.
  // Drawn first and beneath the cards; dragged by their label only (the rest lets clicks through).
  const regionNodes: RegionNode[] = organized
    ? []
    : Object.values(project.regions ?? {}).map((region) => ({
        id: region.id,
        type: 'region',
        position: project.canvas.positions[region.id] ?? { x: 0, y: 0 },
        width: region.size.w,
        height: region.size.h,
        zIndex: -1,
        dragHandle: '.region-head',
        data: { region },
      }))

  const sequence: Edge[] = chapterNodes.slice(1).map((next, i) => {
    const before = chapterNodes[i]
    // On to the row below: out underneath and in from above, so the line runs between the rows.
    const newRow = next.position.x < before.position.x && next.position.y >= before.position.y + CARD_SIZE.chapter.h
    return {
      id: `seq_${before.id}_${next.id}`,
      source: before.id,
      sourceHandle: newRow ? 'bottom' : 'right',
      target: next.id,
      targetHandle: newRow ? 'top' : 'left',
      className: focus ? 'edge-sequence is-dim' : 'edge-sequence',
      selectable: false,
    }
  })

  // Where each card is, for lines with no sides of their own. The first chapter has no left point.
  const drawn = new Map<Id, ChapterNode | CodexNode | NoteNode>([...chapterNodes, ...codexNodes, ...noteNodes].map((n) => [n.id, n]))
  const box = (id: Id) => {
    const node = drawn.get(id)!
    return { ...node.position, ...CARD_SIZE[node.type] }
  }
  const sidesFor = (from: Id, to: Id, fromSide?: CardSide, toSide?: CardSide) => {
    const facing = facingSides(box(from), box(to))
    const first = project.chapterOrder[0]
    const fix = (id: Id, side: CardSide): CardSide => (id === first && side === 'left' ? 'top' : side)
    return { sourceHandle: fix(from, fromSide ?? facing.fromSide), targetHandle: fix(to, toSide ?? facing.toSide) }
  }

  // Links: any card to any card, between the points the writer drew them from (or the facing sides).
  // Only cards that are drawn: a chapter can exist without a place in the order (a damaged project file).
  const isCard = (id: Id) => drawn.has(id)
  const nameOf = (id: Id) => project.chapters[id]?.title.trim() || project.codex[id]?.name.trim() || (project.notes?.[id] ? 'a note' : 'a card')
  const relationships: Edge[] = project.relationships
    .filter((r) => isCard(r.from) && isCard(r.to))
    .map((link) => {
      // As it stands at the chapter looked at, and what it turns into later.
      const r = linkAt(link, project, options.asOf ?? null)
      const next = stagesAround(link, project, options.asOf ?? null).next
      const later = next && `${stageWords(project, next)} ${sinceWords(project, next)}`
      const kind = linkInfo(project, r)
      const named = kind.id === PLAIN_LINK ? '' : ` (${kind.label.toLowerCase()})`
      return {
        id: r.id,
        type: 'link',
        source: r.from,
        target: r.to,
        ...sidesFor(r.from, r.to, r.fromSide, r.toSide),
        label: r.label || undefined,
        ariaLabel: `Link from ${nameOf(r.from)} to ${nameOf(r.to)}${named}${r.label ? `: ${r.label}` : ''}${later ? `, ${later}` : ''}`,
        // Its kind's tint and line (see linkStyle.ts), and its kind for the filter.
        style: linkStyleVars(kind) as CSSProperties,
        // `free`: the writer didn't pick its points, so it may leave its cards from any side (see linkRoute.ts).
        data: { linkKind: kind.id, ...(later && { later }), ...(!link.fromSide && !link.toSide && { free: true }) },
        className: [
          'edge-relationship',
          project.chapters[r.from] && project.chapters[r.to] && 'edge-chapter-link',
          constellation && 'edge-constellation',
          focus && !(focus.primary.has(r.from) && focus.primary.has(r.to)) && !(r.from === options.focusId || r.to === options.focusId) && 'is-dim',
        ]
          .filter(Boolean)
          .join(' '),
        // Links curve along their path like the dotted lines, with no arrowheads:
        // a link says two cards belong together, not which way.
        interactionWidth: 16,
      }
    })

  // In focus: dashed "appears in" lines from each chapter to its entries, for what's lit.
  const appears: Edge[] = !focus
    ? []
    : project.chapterOrder.flatMap((ch) =>
        (apps.byChapter[ch] ?? [])
          .filter((e) => project.codex[e] && (ch === options.focusId || e === options.focusId))
          .map((e) => ({
            id: `appears_${ch}_${e}`,
            source: ch,
            target: e,
            ...sidesFor(ch, e),
            className: 'edge-appears',
            selectable: false,
            focusable: false,
          })),
      )

  // Each card is named for screen readers (its own text runs together: "1DraftThe Lantern Road…").
  const nodes = ([...regionNodes, ...chapterNodes, ...codexNodes, ...noteNodes] as CanvasNode[]).map((n) => ({ ...n, ariaLabel: cardLabel(n, project) }) as CanvasNode)
  return { nodes, edges: [...sequence, ...relationships, ...appears] }
}
