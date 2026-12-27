/**
 * Several links between the same two cards, fanned out: the top link keeps
 * its line, the others arch out on either side of it between the same two
 * points, and every label finds a place beside its own line, clear of the
 * other lines, the other labels and the two cards. Pure.
 */
import type { Edge } from '@xyflow/react'
import type { Box } from './regions'
import { LABEL_GAP, type Point } from './linkLabel'

/** A cubic curve's four points. */
export type Curve = readonly [Point, Point, Point, Point]

/** A label's size (canvas units). */
export interface Size {
  w: number
  h: number
}

/** What a line in a fan knows about its pair, on its edge's `data.fan`. */
export interface FanData {
  /** The pair's links shown, the top one first, with what each says. */
  links: { id: string; label: string }[]
  /** Which of them this is (0 is the top one). */
  index: number
}

/**
 * Draw one line per pair, or all of them. A pair with several links gets
 * `data.fan` on its edges; closed, only the top one is drawn. The others take
 * the top link's points and direction, so they arch around it.
 */
export function fanEdges(edges: Edge[], open: boolean): Edge[] {
  const pairs = new Map<string, Edge[]>()
  const keyOf = (e: Edge) => (e.type === 'link' ? [e.source, e.target].sort().join('|') : null)
  for (const e of edges) {
    const key = keyOf(e)
    if (key) pairs.set(key, [...(pairs.get(key) ?? []), e])
  }
  return edges.flatMap((e) => {
    const key = keyOf(e)
    const pair = key ? pairs.get(key)! : [e]
    if (pair.length < 2) return [e]
    const index = pair.indexOf(e)
    if (!open && index > 0) return []
    const top = pair[0]
    const more = pair.length - 1
    const fan: FanData = { links: pair.map((l) => ({ id: l.id, label: typeof l.label === 'string' ? l.label : '' })), index }
    return [
      {
        ...e,
        source: top.source,
        target: top.target,
        sourceHandle: top.sourceHandle,
        targetHandle: top.targetHandle,
        data: { ...e.data, fan, free: top.data?.free },
        ...(!open && { ariaLabel: `${e.ariaLabel ?? ''}, and ${more} more ${more === 1 ? 'link' : 'links'}` }),
      },
    ]
  })
}

/** Which step out from the top link each one takes: 0, then one below, one above, two below… */
export function fanStep(index: number): number {
  const out = Math.ceil(index / 2)
  return index % 2 ? -out : out
}

/** Straight out from the line between a curve's ends: up, or right for an upright one. */
export function outward([a, , , d]: Curve): Point {
  const dx = d.x - a.x
  const dy = d.y - a.y
  const length = Math.hypot(dx, dy)
  if (!length) return { x: 0, y: -1 }
  const out = { x: dy / length, y: -dx / length }
  return Math.abs(out.y) < 0.05 ? (out.x < 0 ? { x: -out.x, y: -out.y } : out) : out.y > 0 ? { x: -out.x, y: -out.y } : out
}

/** The curve arched out so its middle moves by `by`; its ends stay on their points. */
export function arch(curve: Curve, by: number): Curve {
  const out = outward(curve)
  // A cubic's middle moves three quarters as far as its two inner points do.
  const k = (by * 4) / 3
  const move = (p: Point) => ({ x: p.x + out.x * k, y: p.y + out.y * k })
  return [curve[0], move(curve[1]), move(curve[2]), curve[3]]
}

/** A curve as an SVG path. */
export function pathOf([a, b, c, d]: Curve): string {
  return `M${a.x},${a.y} C${b.x},${b.y} ${c.x},${c.y} ${d.x},${d.y}`
}

/** The point a fraction `t` along a curve. */
export function pointAt([a, b, c, d]: Curve, t: number): Point {
  const u = 1 - t
  const mix = (k: 'x' | 'y') => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]
  return { x: mix('x'), y: mix('y') }
}

/** The way out from a curve at `t`, on the same side as `out`. */
function sideways([a, b, c, d]: Curve, t: number, out: Point): Point {
  const u = 1 - t
  const slope = (k: 'x' | 'y') => u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k])
  const dx = slope('x')
  const dy = slope('y')
  const length = Math.hypot(dx, dy)
  if (!length) return out
  const n = { x: dy / length, y: -dx / length }
  return n.x * out.x + n.y * out.y < 0 ? { x: -n.x, y: -n.y } : n
}

/** The least and most room between two lines at their middles. */
const STEP = { least: 22, most: 74 }
/** Points checked along each line. */
const SAMPLES = 40
/** Where along its line a label may sit: the middle first, then toward either end. */
const PLACES = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]
/** How far out from its line a label may be moved to clear the line's own bend. */
const REACH = 30

/** How much of one box another covers, 0..1 of the smaller one. */
function covers(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return w > 0 && h > 0 ? (w * h) / Math.max(1, Math.min(a.w * a.h, b.w * b.h)) : 0
}

/** Where everything in an open fan goes. */
export interface FanLayout {
  curves: Curve[]
  /** Each label's centre. */
  spots: Point[]
}

/**
 * Lay out a fan around the top link's line.
 *
 * Lines stand far enough apart for a label to fit between two of them where
 * the pair has room for that. Labels are then placed one by one, the top
 * link's first: every spot beside (or, as a last resort, on) its line is
 * weighed by what it would cover, and the cheapest wins.
 * @param top - The top link's line.
 * @param labels - Each link's label size, the top one first (0 by 0 for none).
 * @param cards - The two cards, which labels keep off.
 */
export function fanLayout(top: Curve, labels: readonly Size[], cards: readonly Box[] = []): FanLayout {
  const out = outward(top)
  const chord = Math.hypot(top[3].x - top[0].x, top[3].y - top[0].y)
  const room = Math.max(...labels.map((l) => Math.abs(out.x) * l.w + Math.abs(out.y) * l.h)) + LABEL_GAP * 2 + 2
  // Short links don't balloon: the step stays in proportion to their length.
  const step = Math.max(STEP.least, Math.min(room, STEP.most, Math.max(STEP.least, chord * 0.32)))
  const curves = labels.map((_, i) => arch(top, fanStep(i) * step))
  const lines = curves.map((c) => Array.from({ length: SAMPLES + 1 }, (_, i) => pointAt(c, i / SAMPLES)))

  const placed: Box[] = []
  const spots = labels.map((size, i): Point => {
    if (!size.w) return pointAt(curves[i], 0.5)
    const halfW = size.w / 2 + LABEL_GAP
    const halfH = size.h / 2 + LABEL_GAP - 1
    const boxAt = (p: Point): Box => ({ x: p.x - halfW, y: p.y - halfH, w: halfW * 2, h: halfH * 2 })
    const crossed = (line: Point[], p: Point) => line.filter((q) => Math.abs(q.x - p.x) < halfW - 0.5 && Math.abs(q.y - p.y) < halfH - 0.5).length
    const outer = fanStep(i) < 0 ? -1 : 1
    let best = { spot: pointAt(curves[i], 0.5), cost: Infinity }
    const weigh = (spot: Point, fixed: number) => {
      const box = boxAt(spot)
      const cost =
        fixed +
        placed.reduce((sum, b) => sum + (covers(box, b) > 0 ? 400 + 800 * covers(box, b) : 0), 0) +
        cards.reduce((sum, b) => sum + (covers(box, b) > 0 ? 300 + 600 * covers(box, b) : 0), 0) +
        lines.reduce((sum, line, l) => sum + (l === i ? 0 : crossed(line, spot) ? 90 + 6 * crossed(line, spot) : 0), 0)
      if (cost < best.cost) best = { spot, cost }
    }
    for (const t of PLACES) {
      const on = pointAt(curves[i], t)
      const n = sideways(curves[i], t, out)
      const away = Math.abs(t - 0.5) * 60
      for (const side of [outer, -outer]) {
        const start = Math.abs(n.x) * halfW + Math.abs(n.y) * halfH
        // Straight out from the line, until its own bend is clear too.
        for (let far = start; far <= start + REACH; far += 2) {
          const spot = { x: on.x + n.x * far * side, y: on.y + n.y * far * side }
          if (crossed(lines[i], spot)) continue
          weigh(spot, away + (far - start) + (side === outer ? 0 : 12))
          break
        }
      }
      // On the line itself (its halo keeps it readable): better than on somebody else's.
      weigh(on, away + 60)
    }
    placed.push(boxAt(best.spot))
    return best.spot
  })
  return { curves, spots }
}
