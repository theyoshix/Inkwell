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

/**
 * Turn the project into canvas nodes and edges. Cards without a saved
 * position get a default layout: chapters along the top in manuscript
 * order, codex entries in one row per kind underneath.
 */
export function buildGraph(project: Project): { nodes: CanvasNode[]; edges: Edge[] } {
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
      className: 'edge-relationship',
      markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      interactionWidth: 16,
    }))

  return { nodes: [...chapterNodes, ...codexNodes], edges: [...sequence, ...relationships] }
}
