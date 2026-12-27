/**
 * Ornaments for scene breaks and under chapter titles, drawn as shapes
 * rather than taken from a font, so they look the same in print and in an
 * e-book whatever typeface is used. Centred on 0,0.
 */

/** An ornament, or `asterisks` for a plain "* * *" in the book's own typeface. */
export type OrnamentId = 'asterisks' | 'dots' | 'diamonds' | 'rule' | 'star' | 'moon' | 'leaves' | 'flourish'

/** One drawn ornament: an SVG path, how far it reaches from its middle, and its scale (type sizes per unit). */
export interface Ornament {
  path: string
  /** Half its width and half its height, in the path's units. */
  halfWidth: number
  halfHeight: number
  scale: number
}

/** A path and its mirror image, left to right. Every point is written "x,y". */
const mirrored = (path: string) => `${path} ${path.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x: string, y: string) => `${-Number(x)},${y}`)}`
const dot = (x: number, r: number) => `M${x - r},0 A${r},${r} 0 1 0 ${x + r},0 A${r},${r} 0 1 0 ${x - r},0 Z`
const diamond = (x: number, r: number) => `M${x},${-r} L${x + r},0 L${x},${r} L${x - r},0 Z`

const DRAWN: Record<Exclude<OrnamentId, 'asterisks'>, Ornament> = {
  dots: { path: [-14, 0, 14].map((x) => dot(x, 2)).join(' '), halfWidth: 16, halfHeight: 2, scale: 0.075 },
  diamonds: { path: `${diamond(0, 5)} ${diamond(-13, 2.6)} ${diamond(13, 2.6)}`, halfWidth: 15.6, halfHeight: 5, scale: 0.07 },
  rule: { path: 'M-30,-0.4 L30,-0.4 L30,0.4 L-30,0.4 Z', halfWidth: 30, halfHeight: 0.4, scale: 0.07 },
  star: { path: 'M0,-10 Q1.4,-1.4 10,0 Q1.4,1.4 0,10 Q-1.4,1.4 -10,0 Q-1.4,-1.4 0,-10 Z', halfWidth: 10, halfHeight: 10, scale: 0.055 },
  moon: { path: 'M2.5,-9.7 A10,10 0 1 0 9.7,2.5 A8,8 0 1 1 2.5,-9.7 Z', halfWidth: 10, halfHeight: 10, scale: 0.05 },
  leaves: { path: `${diamond(0, 2)} ${mirrored('M5,1 C9,-6 17,-7 25,-2 C18,3 11,4.5 5,1 Z')}`, halfWidth: 25, halfHeight: 7, scale: 0.055 },
  flourish: { path: `${diamond(0, 2.6)} ${mirrored('M6,0 C16,-9 27,8 46,-1 C28,11 17,-5.5 6,0 Z')}`, halfWidth: 46, halfHeight: 7, scale: 0.05 },
}

/** The ornaments, in the order they're offered. */
export const ORNAMENTS: readonly { id: OrnamentId; label: string }[] = [
  { id: 'asterisks', label: 'Asterisks' },
  { id: 'dots', label: 'Dots' },
  { id: 'diamonds', label: 'Diamonds' },
  { id: 'rule', label: 'A short line' },
  { id: 'star', label: 'A star' },
  { id: 'moon', label: 'A crescent moon' },
  { id: 'leaves', label: 'Leaves' },
  { id: 'flourish', label: 'A flourish' },
]

/** An ornament's drawing, or null for asterisks. */
export const drawnOrnament = (id: OrnamentId): Ornament | null => (id === 'asterisks' ? null : DRAWN[id])

/** An ornament's box for an SVG's `viewBox`, and its size in ems. */
export function ornamentBox({ halfWidth, halfHeight, scale }: Ornament) {
  return { viewBox: `${-halfWidth} ${-halfHeight} ${halfWidth * 2} ${halfHeight * 2}`, width: Number((halfWidth * 2 * scale).toFixed(3)), height: Number((halfHeight * 2 * scale).toFixed(3)) }
}
