/**
 * SVG path of the lit part of a moon disc at a phase (0 new, 0.5 full).
 * Waxing moons are lit on the right, waning on the left (northern sky).
 *
 * The outline is half the disc on the lit side, closed by the terminator: an
 * ellipse whose width shrinks from a full half-disc (new/full) to a straight
 * line (quarters), bulging toward the lit side for a crescent and away from it
 * for a gibbous moon.
 *
 * @returns '' for a new moon (nothing lit).
 */
export function moonLitPath(phase: number, cx: number, cy: number, r: number): string {
  const p = ((phase % 1) + 1) % 1
  const c = Math.cos(2 * Math.PI * p) // 1 new … -1 full
  if (c > 0.999) return ''
  const waxing = p < 0.5
  const rx = Math.abs(c) * r
  const outerSweep = waxing ? 1 : 0
  const innerSweep = (c > 0) === waxing ? 0 : 1
  const top = `${cx} ${cy - r}`
  const bottom = `${cx} ${cy + r}`
  return `M ${top} A ${r} ${r} 0 0 ${outerSweep} ${bottom} A ${rx} ${r} 0 0 ${innerSweep} ${top} Z`
}

/**
 * How far to turn a `moonLitPath` drawing (degrees, clockwise) so its lit
 * side faces the bright limb: the path lights the right while waxing and the
 * left while waning; the real sky tips that (a crescent low at dusk is lit
 * from below, and the southern hemisphere sees it mirrored).
 */
export function limbRotation(phase: number, limb: number): number {
  const actual = Math.atan2(-Math.cos(limb), -Math.sin(limb)) // screen direction of the lit side, y down
  const drawn = phase < 0.5 ? 0 : Math.PI
  return Math.round((((actual - drawn) * 180) / Math.PI + 540) % 360) - 180
}
