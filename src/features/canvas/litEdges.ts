import type { Edge } from '@xyflow/react'
import type { LitPair } from './litPairStore'

/** The lines with one pair's lit: brighter than the rest, and never dimmed by the canvas's focus. */
export function litEdges(edges: Edge[], pair: LitPair | null): Edge[] {
  if (!pair) return edges
  const [a, b] = pair
  return edges.map((e) => {
    if (e.type !== 'link' || !((e.source === a && e.target === b) || (e.source === b && e.target === a))) return e
    const rest = (e.className ?? '').split(' ').filter((c) => c && c !== 'is-dim')
    return { ...e, className: [...rest, 'is-lit'].join(' ') }
  })
}
