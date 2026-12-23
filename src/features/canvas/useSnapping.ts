import { NodeChangeset, type ReactFlowInstance } from '@xyflow/react'
import { useRef, useState } from 'react'
import type { CanvasNode } from './buildGraph'
import type { Box } from './regions'
import { boxAround, SNAP_REACH, snapBox, type SnapGuide } from './snapping'

/** Snapping for one canvas (see `useSnapping`). */
export interface Snapping {
  /** The lines to show now. */
  guides: SnapGuide[]
  /** A drag began. `carried` are cards that follow it without being dragged themselves (a region's). */
  start: (carried?: Iterable<string>) => void
  /** React Flow's changes, with what's being dragged nudged into line. */
  adjust: (changes: NodeChangeset<CanvasNode>) => NodeChangeset<CanvasNode>
  /** The nudge right now: React Flow's drag events give the place without it. */
  nudge: () => { x: number; y: number }
  /** The drag ended: hide the lines and forget it. @returns the last nudge. */
  stop: () => { x: number; y: number }
}

/**
 * Lines cards up as they're dragged (see snapping.ts). Cards line up with the
 * cards in view, and regions with regions. What's dragged and what it can line
 * up with are worked out once, on the drag's first move.
 *
 * @param on - Whether the writer has snapping turned on.
 * @param boxOf - Where a node sits and how big it's drawn.
 */
export function useSnapping(flow: ReactFlowInstance<CanvasNode>, on: boolean, boxOf: (n: CanvasNode) => Box): Snapping {
  const [guides, setGuides] = useState<SnapGuide[]>([])
  const drag = useRef<{ carried: Set<string>; sizes?: Map<string, Box>; others: Box[]; nudge: { x: number; y: number } } | null>(null)

  const show = (next: SnapGuide[]) => setGuides((now) => (now.length || next.length ? next : now))

  return {
    guides,
    start: (carried = []) => {
      drag.current = on ? { carried: new Set(carried), others: [], nudge: { x: 0, y: 0 } } : null
    },
    adjust: (changes) => {
      const d = drag.current
      if (!d) return changes
      const moves = changes.getByType('position').flatMap((c) => (c.position ? [{ id: c.id, position: c.position }] : []))
      if (!moves.length) return changes
      if (!d.sizes) {
        const moving = new Set(moves.map((m) => m.id))
        const nodes = flow.getNodes()
        d.sizes = new Map(nodes.filter((n) => moving.has(n.id)).map((n) => [n.id, boxOf(n)]))
        const regionsOnly = nodes.filter((n) => moving.has(n.id)).every((n) => n.type === 'region')
        d.others = nodes.filter((n) => !moving.has(n.id) && !d.carried.has(n.id) && (n.type === 'region') === regionsOnly).map(boxOf)
      }
      const { zoom } = flow.getViewport()
      const pane = document.querySelector('.workspace .react-flow')?.getBoundingClientRect()
      const from = pane && flow.screenToFlowPosition({ x: pane.left, y: pane.top })
      const inView = (b: Box) => !pane || !from || (b.x + b.w > from.x && b.y + b.h > from.y && b.x < from.x + pane.width / zoom && b.y < from.y + pane.height / zoom)
      const box = boxAround(moves.map((m) => ({ ...(d.sizes!.get(m.id) ?? { w: 0, h: 0 }), ...m.position })))
      const snap = snapBox(box, d.others.filter(inView), SNAP_REACH / zoom)
      d.nudge = { x: snap.dx, y: snap.dy }
      show(snap.guides)
      if (!snap.dx && !snap.dy) return changes
      return new NodeChangeset<CanvasNode>(
        changes.toArray().map((c) => (c.type === 'position' && c.position ? { ...c, position: { x: c.position.x + snap.dx, y: c.position.y + snap.dy } } : c)),
      )
    },
    nudge: () => drag.current?.nudge ?? { x: 0, y: 0 },
    stop: () => {
      const last = drag.current?.nudge ?? { x: 0, y: 0 }
      drag.current = null
      show([])
      return last
    },
  }
}
