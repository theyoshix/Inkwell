/**
 * Links that go around cards. A line drawn straight between two cards in a
 * row runs behind the ones in between, and looks joined to them. When that
 * happens the line bends: arched out from its own course, or, where the
 * writer didn't pick its points, over (or under, or beside) the row from one
 * card's top to the other's. A line with nothing in its way is left alone. Pure.
 */
import { arch, pointAt, type Curve, type Size } from './linkFan'
import { labelSpot, type Point } from './linkLabel'
import type { Box } from './regions'

/** Room kept between a line and a card it goes around. */
const CLEAR = 8
/** Points checked along each line. */
const SAMPLES = 40
/** How far out a line may be sent, nearest first. */
const BENDS = [36, 56, 80, 110, 145, 185]
/** What it costs to touch a card at one point, or to put the label on one, against a unit of bending. */
const COST = { hit: 120, label: 160, loop: 12 }
/** The furthest a line ever strays from its two cards: what's beyond can't be in its way. */
export const STRAY = 260

const inside = (p: Point, b: Box) => p.x > b.x - CLEAR && p.x < b.x + b.w + CLEAR && p.y > b.y - CLEAR && p.y < b.y + b.h + CLEAR

/** At how many of the points checked a line runs through one of these cards. */
function hits(curve: Curve, cards: readonly Box[]): number {
  let n = 0
  for (let i = 0; i <= SAMPLES; i++) {
    const p = pointAt(curve, i / SAMPLES)
    if (cards.some((b) => inside(p, b))) n++
  }
  return n
}

/** From one card round to the other, leaving and arriving on the same side of both. */
function loops(a: Box, b: Box, by: number): Curve[] {
  const k = (by * 4) / 3
  const [ax, ay, bx, by_] = [a.x + a.w / 2, a.y + a.h / 2, b.x + b.w / 2, b.y + b.h / 2]
  if (Math.abs(bx - ax) >= Math.abs(by_ - ay)) {
    const over = Math.min(a.y, b.y) - k
    const under = Math.max(a.y + a.h, b.y + b.h) + k
    return [
      [{ x: ax, y: a.y }, { x: ax, y: over }, { x: bx, y: over }, { x: bx, y: b.y }],
      [{ x: ax, y: a.y + a.h }, { x: ax, y: under }, { x: bx, y: under }, { x: bx, y: b.y + b.h }],
    ]
  }
  const right = Math.max(a.x + a.w, b.x + b.w) + k
  const left = Math.min(a.x, b.x) - k
  return [
    [{ x: a.x + a.w, y: ay }, { x: right, y: ay }, { x: right, y: by_ }, { x: b.x + b.w, y: by_ }],
    [{ x: a.x, y: ay }, { x: left, y: ay }, { x: left, y: by_ }, { x: b.x, y: by_ }],
  ]
}

/**
 * The course a link takes.
 * @param straight - Its line as drawn with nothing in the way.
 * @param cards - The other cards near it.
 * @param ends - Its own two cards, when it may leave them from any side (left out when the writer chose the points).
 * @param label - Its label's size, kept off the cards too where there's a choice.
 */
export function routeAround(straight: Curve, cards: readonly Box[], ends?: readonly [Box, Box], label: Size = { w: 0, h: 0 }): Curve {
  if (!cards.length || !hits(straight, cards)) return straight
  const costOf = (curve: Curve, bend: number) => {
    let cost = hits(curve, cards) * COST.hit + bend
    if (label.w) {
      const spot = labelSpot([...curve] as Parameters<typeof labelSpot>[0], label)
      if (cards.some((b) => Math.abs(spot.x - b.x - b.w / 2) < (b.w + label.w) / 2 && Math.abs(spot.y - b.y - b.h / 2) < (b.h + label.h) / 2)) cost += COST.label
    }
    return cost
  }
  let best = { curve: straight, cost: costOf(straight, 0) }
  const weigh = (curve: Curve, bend: number) => {
    const cost = costOf(curve, bend)
    if (cost < best.cost) best = { curve, cost }
  }
  for (const by of BENDS) {
    weigh(arch(straight, by), by)
    weigh(arch(straight, -by), by)
    if (ends) for (const loop of loops(ends[0], ends[1], by)) weigh(loop, by + COST.loop)
    // Going further out only costs more.
    if (best.cost <= by) break
  }
  return best.curve
}
