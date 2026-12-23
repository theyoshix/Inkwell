/**
 * Snapping: while a card is dragged, its centre or an edge catches on another
 * card's. Centres win over edges: link points sit halfway along each side, so
 * two cards whose centres line up are joined by a perfectly straight line,
 * whatever their sizes. Pure; useSnapping.ts runs it during a drag.
 */
import type { Box } from './regions'

/** How close (screen pixels) a card comes before it catches. */
export const SNAP_REACH = 8

/** A line showing what a dragged card has lined up with. */
export interface SnapGuide {
  /** `x`: an upright line at that x. `y`: a level line at that y. */
  axis: 'x' | 'y'
  /** Where the line is, across its axis. */
  at: number
  /** Where it starts and ends: far enough to touch every card on it. */
  from: number
  to: number
}

/** How far to nudge what's being dragged, and the lines to show. */
export interface Snap {
  dx: number
  dy: number
  guides: SnapGuide[]
}

type Axis = SnapGuide['axis']
type Part = 'centre' | 'start' | 'end'
const PARTS: Part[] = ['centre', 'start', 'end']

/** Where part of a box is along an axis. */
function partAt(box: Box, axis: Axis, part: Part): number {
  const start = axis === 'x' ? box.x : box.y
  const size = axis === 'x' ? box.w : box.h
  return part === 'start' ? start : part === 'end' ? start + size : start + size / 2
}

/** The nudge on one axis: the nearest centre in reach, or else the nearest matching edge. */
function nearest(box: Box, others: Box[], axis: Axis, reach: number): { by: number; part: Part } | null {
  for (const parts of [PARTS.slice(0, 1), PARTS.slice(1)]) {
    let best: { by: number; part: Part } | null = null
    for (const other of others) {
      for (const part of parts) {
        const by = partAt(other, axis, part) - partAt(box, axis, part)
        if (Math.abs(by) <= reach && (!best || Math.abs(by) < Math.abs(best.by))) best = { by, part }
      }
    }
    if (best) return best
  }
  return null
}

/**
 * Line a dragged box up with the others.
 *
 * @param box - Where the drag has it now (several cards: the box around them).
 * @param others - The cards it can line up with.
 * @param reach - How close counts, in canvas units.
 */
export function snapBox(box: Box, others: Box[], reach: number): Snap {
  const x = nearest(box, others, 'x', reach)
  const y = nearest(box, others, 'y', reach)
  const dx = x?.by ?? 0
  const dy = y?.by ?? 0
  const placed = { ...box, x: box.x + dx, y: box.y + dy }
  const guide = (axis: Axis, part: Part): SnapGuide => {
    const at = partAt(placed, axis, part)
    const across: Axis = axis === 'x' ? 'y' : 'x'
    const touching = [placed, ...others.filter((o) => Math.abs(partAt(o, axis, part) - at) < 0.5)]
    return {
      axis,
      at,
      from: Math.min(...touching.map((b) => partAt(b, across, 'start'))),
      to: Math.max(...touching.map((b) => partAt(b, across, 'end'))),
    }
  }
  return { dx, dy, guides: [...(x ? [guide('x', x.part)] : []), ...(y ? [guide('y', y.part)] : [])] }
}

/** The box around several boxes. */
export function boxAround(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x))
  const y = Math.min(...boxes.map((b) => b.y))
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y }
}
