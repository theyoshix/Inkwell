import { MarkerType, type Edge, type Node } from '@xyflow/react'
import type { Chapter, CodexEntry, CodexKind, Project } from '@/domain/types'

/** Canvas node for a chapter card; `index` is its position in the manuscript. */
export type ChapterNode = Node<{ chapter: Chapter; index: number }, 'chapter'>
/** Canvas node for a codex card. */
export type CodexNode = Node<{ entry: CodexEntry }, 'codex'>
/** Any card on the workspace canvas. */
export type CanvasNode = ChapterNode | CodexNode

const COLUMN = 260
const KIND_ROWS: CodexKind[] = ['character', 'item', 'location', 'faction', 'lore']

/** How the skin wants the graph drawn. */
export interface GraphOptions {
  /** `constellation`: straight lines between entries, like star charts. Default: curves. */
  relationshipStyle?: 'curve' | 'constellation'
}

/**
 * Turn the project into canvas nodes and edges. Cards without a saved
 * position get a default layout: chapters along the top in manuscript
 * order, codex entries in one row per kind underneath.
 */
export function buildGraph(project: Project, options: GraphOptions = {}): { nodes: CanvasNode[]; edges: Edge[] } {
  const constellation = options.relationshipStyle === 'constellation'
  const saved = project.canvas.positions

  const chapterNodes: ChapterNode[] = project.chapterOrder.map((id, index) => ({
    id,
    type: 'chapter',
    position: saved[id] ?? { x: index * COLUMN, y: 0 },
    data: { chapter: project.chapters[id], index },
  }))

  const perKind = new Map<CodexKind, number>()
  const codexNodes: CodexNode[] = Object.values(project.codex).map((entry) => {
    const col = perKind.get(entry.kind) ?? 0
    perKind.set(entry.kind, col + 1)
    const row = KIND_ROWS.indexOf(entry.kind)
    return {
      id: entry.id,
      type: 'codex',
      position: saved[entry.id] ?? { x: col * COLUMN, y: 240 + row * 150 },
      data: { entry },
    }
  })

  const sequence: Edge[] = project.chapterOrder.slice(1).map((id, i) => ({
    id: `seq_${project.chapterOrder[i]}_${id}`,
    source: project.chapterOrder[i],
    target: id,
    className: 'edge-sequence',
    selectable: false,
  }))

  const relationships: Edge[] = project.relationships
    .filter((r) => project.codex[r.from] && project.codex[r.to])
    .map((r) => ({
      id: r.id,
      source: r.from,
      target: r.to,
      label: r.label,
      className: constellation ? 'edge-relationship edge-constellation' : 'edge-relationship',
      // Constellations are straight star-to-star lines with a small direction mark.
      ...(constellation && { type: 'straight' }),
      markerEnd: constellation ? { type: MarkerType.Arrow, width: 12, height: 12 } : { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      interactionWidth: 16,
    }))

  return { nodes: [...chapterNodes, ...codexNodes], edges: [...sequence, ...relationships] }
}
