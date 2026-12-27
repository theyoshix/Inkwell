/**
 * Which lines are under the pointer. Each line has a wide unseen band that
 * catches a click, so where lines cross or run together the browser gives it
 * to whichever was painted last. This finds them all, the nearest first.
 */
import type { Point } from './linkLabel'

/** A line's id, with points along it. */
export interface SampledLine {
  id: string
  points: Point[]
}

/** How far a spot is from a stretch between two points. */
function distanceTo(at: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const along = Math.min(1, Math.max(0, ((at.x - a.x) * dx + (at.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(at.x - a.x - dx * along, at.y - a.y - dy * along)
}

/** The lines' ids by how near each passes to a spot, the nearest first. */
export function nearestFirst(lines: SampledLine[], at: Point): string[] {
  const far = ({ points }: SampledLine) => Math.min(Infinity, ...points.slice(1).map((p, i) => distanceTo(at, points[i], p)))
  return lines
    .map((line) => ({ id: line.id, far: far(line) }))
    .toSorted((a, b) => a.far - b.far)
    .map((l) => l.id)
}

/** Enough points along a drawn line, in screen pixels, for its curve to be followed closely. */
const SAMPLES = 32

function sample(id: string, path: SVGPathElement): SampledLine | null {
  const matrix = path.getScreenCTM()
  if (!matrix) return null
  const length = path.getTotalLength()
  return { id, points: Array.from({ length: SAMPLES + 1 }, (_, i) => path.getPointAtLength((length * i) / SAMPLES).matrixTransform(matrix)) }
}

/** The ids of the canvas lines whose band is under a point on the screen, the nearest first. */
export function linesAt(at: Point): string[] {
  const edges = new Set(document.elementsFromPoint(at.x, at.y).flatMap((el) => el.closest<SVGGElement>('.react-flow__edge') ?? []))
  const lines = [...edges].flatMap((edge) => {
    const path = edge.querySelector<SVGPathElement>('.react-flow__edge-path')
    return (path && edge.dataset.id && sample(edge.dataset.id, path)) || []
  })
  return nearestFirst(lines, at)
}
