/**
 * The shapes card faces are cut to, defined once for both the cards (as CSS
 * `clip-path`) and the crop dialog's mask (as an SVG path on a 100 x 100
 * box), so what the writer crops is exactly what the card shows.
 */
import type { FaceShape } from '@/domain/types'

/** A face shape. `strip` is a chapter card's wide banner. */
export type CardShape = FaceShape | 'strip'

interface ShapeDef {
  /** CSS clip-path for the face (percent of its box). */
  clip: string
  /** The same outline as an SVG path, in a 100 x 100 box (`strip`: 100 x 25). */
  path: string
}

const poly = (pts: [number, number][]) => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(', ')})`
const svgPoly = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(' L')} Z`

const DIAMOND: [number, number][] = [[50, 0], [100, 50], [50, 100], [0, 50]]
const HEXAGON: [number, number][] = [[25, 3], [75, 3], [100, 50], [75, 97], [25, 97], [0, 50]]
const OCTAGON: [number, number][] = [[30, 0], [70, 0], [100, 30], [100, 70], [70, 100], [30, 100], [0, 70], [0, 30]]

/** Every shape's CSS and SVG outlines. */
export const SHAPES: Record<CardShape, ShapeDef> = {
  circle: { clip: 'circle(50% at 50% 50%)', path: 'M50 0 A50 50 0 1 1 49.99 0 Z' },
  rounded: {
    clip: 'inset(0 round 26%)',
    path: 'M26 0 H74 A26 26 0 0 1 100 26 V74 A26 26 0 0 1 74 100 H26 A26 26 0 0 1 0 74 V26 A26 26 0 0 1 26 0 Z',
  },
  diamond: { clip: poly(DIAMOND), path: svgPoly(DIAMOND) },
  hexagon: { clip: poly(HEXAGON), path: svgPoly(HEXAGON) },
  octagon: { clip: poly(OCTAGON), path: svgPoly(OCTAGON) },
  strip: { clip: 'inset(0 round 6px)', path: 'M0 0 H100 V25 H0 Z' },
}

/** Width over height of a shape's frame. */
export function shapeAspect(shape: CardShape): number {
  return shape === 'strip' ? 4 : 1
}
