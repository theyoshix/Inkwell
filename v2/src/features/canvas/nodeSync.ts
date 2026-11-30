/**
 * Handing rebuilt nodes to React Flow without making it measure them again.
 *
 * The canvas rebuilds its nodes from the project on every change, so typing a
 * name in the inspector rebuilds them on every keystroke. A node object React
 * Flow hasn't seen arrives without a size, and React Flow hides it until it has
 * measured it: every card blinked out for a frame per keystroke (and on
 * Selene, whose canvas is a clear window onto the sky, the moon showed through
 * where they'd been). Carrying each card's last size (and selection) over
 * keeps it on screen; React Flow keeps its link points when a size comes with
 * the node. Cards whose own content changed are listed so their points can be
 * measured again (a renamed card may have grown).
 */
import type { CanvasNode } from './buildGraph'

/** The project object a node draws (its entry, chapter, note or region), plus anything that changes its points. */
function sourceOf(n: CanvasNode): unknown[] {
  switch (n.type) {
    case 'chapter':
      return [n.data.chapter, n.data.index, n.data.image, n.data.cast.length]
    case 'codex':
      return [n.data.entry, n.data.image, n.data.chapters]
    case 'note':
      return [n.data.note]
    case 'region':
      return [n.data.region]
  }
}

/**
 * The rebuilt nodes, each keeping its previous size and selection.
 * @returns The nodes to set, and the ids of cards whose content changed.
 */
export function carryOver(current: CanvasNode[], rebuilt: CanvasNode[]): { nodes: CanvasNode[]; changed: string[] } {
  const before = new Map(current.map((n) => [n.id, n]))
  const changed: string[] = []
  const nodes = rebuilt.map((n): CanvasNode => {
    const old = before.get(n.id)
    if (!old || old.type !== n.type) return n
    const a = sourceOf(old)
    const b = sourceOf(n)
    if (a.some((v, i) => v !== b[i])) changed.push(n.id)
    return { ...n, selected: old.selected, ...(old.measured && { measured: old.measured }) } as CanvasNode
  })
  return { nodes, changed }
}
