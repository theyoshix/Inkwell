/**
 * Where a link's label goes: beside its line rather than across it. Above a
 * level line, to the right of an upright one, and just clear of the curve at
 * any angle between.
 */

/** A point on the canvas. */
export interface Point {
  x: number
  y: number
}

/** Space between a label and its line (canvas units). */
export const LABEL_GAP = 4

/** Points checked along the curve. */
const SAMPLES = 48
/** How far past the straight-line distance to look on a bent line before settling. */
const FURTHEST = 80

/** A cubic curve's four points, read from React Flow's path ("M0,0 C1,1 2,2 3,3"); null if it isn't one. */
export function curveOf(path: string): [Point, Point, Point, Point] | null {
  const n = path.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? []
  if (n.length !== 8 || !n.every(Number.isFinite)) return null
  return [{ x: n[0], y: n[1] }, { x: n[2], y: n[3] }, { x: n[4], y: n[5] }, { x: n[6], y: n[7] }]
}

/** The point a fraction `t` of the way along a curve. */
function along([a, b, c, d]: readonly Point[], t: number): Point {
  const u = 1 - t
  const mix = (k: 'x' | 'y') => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]
  return { x: mix('x'), y: mix('y') }
}

/**
 * The centre of a label of this size, clear of the curve. It starts at the
 * line's middle and moves straight out from it until no part of the line runs
 * through the label.
 */
export function labelSpot(curve: readonly [Point, Point, Point, Point], size: { w: number; h: number }): Point {
  const [a, b, c, d] = curve
  const middle = along(curve, 0.5)
  // The line's direction at its middle, turned a quarter: the way out.
  const dir = { x: d.x + c.x - b.x - a.x, y: d.y + c.y - b.y - a.y }
  const length = Math.hypot(dir.x, dir.y)
  let out = length ? { x: dir.y / length, y: -dir.x / length } : { x: 0, y: -1 }
  // Up from the line; to the right when it's upright.
  if (Math.abs(out.y) < 0.05 ? out.x < 0 : out.y > 0) out = { x: -out.x, y: -out.y }

  const halfW = size.w / 2 + LABEL_GAP
  const halfH = size.h / 2 + LABEL_GAP
  const line = Array.from({ length: SAMPLES + 1 }, (_, i) => along(curve, i / SAMPLES))
  const start = Math.abs(out.x) * halfW + Math.abs(out.y) * halfH
  const at = (far: number) => ({ x: middle.x + out.x * far, y: middle.y + out.y * far })
  for (let far = start; far <= start + FURTHEST; far += 2) {
    const spot = at(far)
    if (!line.some((p) => Math.abs(p.x - spot.x) < halfW - 0.01 && Math.abs(p.y - spot.y) < halfH - 0.01)) return spot
  }
  return at(start)
}
