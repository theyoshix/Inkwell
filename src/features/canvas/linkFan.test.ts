import { getBezierPath, Position, type Edge } from '@xyflow/react'
import { describe, expect, it } from 'vitest'
import { arch, fanEdges, fanLayout, fanStep, pathOf, pointAt, type Curve, type FanData, type Size } from './linkFan'
import { curveOf } from './linkLabel'
import type { Box } from './regions'

const edge = (id: string, source: string, target: string, label?: string, type = 'link'): Edge => ({ id, source, target, label, type, sourceHandle: `${id}-s`, targetHandle: `${id}-t`, ariaLabel: `Link ${id}`, data: { linkKind: 'link' } })
const fanOf = (e: Edge) => (e.data as { fan?: FanData }).fan

describe('fanEdges', () => {
  const edges = [edge('seq', 'a', 'b', undefined, 'default'), edge('r1', 'a', 'b', 'sisters'), edge('r2', 'a', 'c'), edge('r3', 'b', 'a', 'rivals'), edge('r4', 'a', 'b')]
  it('closed, draws the top link of each pair and says how many more there are', () => {
    const drawn = fanEdges(edges, false)
    expect(drawn.map((e) => e.id)).toEqual(['seq', 'r1', 'r2'])
    expect(drawn[1].ariaLabel).toBe('Link r1, and 2 more links')
    expect(fanOf(drawn[1])?.links.map((l) => l.label)).toEqual(['sisters', 'rivals', ''])
    // A pair with one link, and lines that aren't links, are left as they were.
    expect(drawn[0]).toBe(edges[0])
    expect(drawn[2]).toBe(edges[2])
  })
  it('open, draws them all along the top link’s points, whichever way round they were made', () => {
    const drawn = fanEdges(edges, true)
    expect(drawn.map((e) => e.id)).toEqual(['seq', 'r1', 'r2', 'r3', 'r4'])
    expect(drawn[3]).toMatchObject({ source: 'a', target: 'b', sourceHandle: 'r1-s', targetHandle: 'r1-t', ariaLabel: 'Link r3' })
    expect(drawn.map((e) => fanOf(e)?.index)).toEqual([undefined, 0, undefined, 1, 2])
  })
})

describe('arch', () => {
  const flat = curveOf(getBezierPath({ sourceX: 0, sourceY: 0, sourcePosition: Position.Right, targetX: 300, targetY: 0, targetPosition: Position.Left })[0])!
  it('steps out below, above, below…', () => {
    expect([0, 1, 2, 3, 4].map(fanStep)).toEqual([0, -1, 1, -2, 2])
  })
  it('moves a line’s middle by just that much, and leaves its ends', () => {
    const up = arch(flat, 30)
    expect(pointAt(up, 0.5).y).toBeCloseTo(-30)
    expect([up[0], up[3]]).toEqual([flat[0], flat[3]])
    expect(curveOf(pathOf(up))).toEqual(up)
  })
})

/** A pair of cards at an angle, their link points facing, and the top link's line between them. */
function pair(dx: number, dy: number): { top: Curve; cards: Box[] } {
  const a = { x: 0, y: 0, w: 180, h: 46 }
  const b = { x: dx, y: dy, w: 180, h: 46 }
  const across = Math.abs(dx) >= Math.abs(dy)
  const [s, t] = across
    ? dx > 0 ? [Position.Right, Position.Left] : [Position.Left, Position.Right]
    : dy > 0 ? [Position.Bottom, Position.Top] : [Position.Top, Position.Bottom]
  const at = (c: Box, p: Position) => ({ x: p === Position.Left ? c.x : p === Position.Right ? c.x + c.w : c.x + c.w / 2, y: p === Position.Top ? c.y : p === Position.Bottom ? c.y + c.h : c.y + c.h / 2 })
  const from = at(a, s)
  const to = at(b, t)
  const [path] = getBezierPath({ sourceX: from.x, sourceY: from.y, sourcePosition: s, targetX: to.x, targetY: to.y, targetPosition: t })
  return { top: curveOf(path)!, cards: [a, b] }
}
const label = (text: string): Size => ({ w: text.length * 5.5, h: 12 })
const boxAt = (p: { x: number; y: number }, s: Size): Box => ({ x: p.x - s.w / 2, y: p.y - s.h / 2, w: s.w, h: s.h })
const touch = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const crosses = (c: Curve, b: Box) => Array.from({ length: 201 }, (_, i) => pointAt(c, i / 200)).some((p) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h)

describe('fanLayout', () => {
  const says = ['sisters', 'rivals', 'classmates'].map(label)
  // Level, sloping either way, upright; both directions.
  const angles = [[460, 0], [-460, 0], [460, 140], [460, -140], [520, 320], [-520, 300], [0, 300], [0, -300], [140, 380], [-160, 400]] as const

  it.each(angles)('gives each of three labels its own room (%i, %i)', (dx, dy) => {
    const { top, cards } = pair(dx, dy)
    const { curves, spots } = fanLayout(top, says, cards)
    const boxes = spots.map((p, i) => boxAt(p, says[i]))
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) expect(touch(boxes[i], boxes[j])).toBe(false)
      for (const c of cards) expect(touch(boxes[i], c)).toBe(false)
      curves.forEach((c, l) => l !== i && expect(crosses(c, boxes[i])).toBe(false))
    }
  })

  it.each([2, 4, 5, 6])('keeps %i labels off each other on a level line', (n) => {
    const { top, cards } = pair(520, 40)
    const many = Array.from({ length: n }, (_, i) => label('a longer label'.slice(0, 6 + i)))
    const boxes = fanLayout(top, many, cards).spots.map((p, i) => boxAt(p, many[i]))
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(touch(a, b)).toBe(false)))
  })

  it('leaves the top link where it was, and each label nearest its own line', () => {
    const { top, cards } = pair(460, 0)
    const { curves, spots } = fanLayout(top, says, cards)
    expect(curves[0]).toEqual(top)
    const far = (c: Curve, p: { x: number; y: number }) => Math.min(...Array.from({ length: 101 }, (_, i) => Math.hypot(pointAt(c, i / 100).x - p.x, pointAt(c, i / 100).y - p.y)))
    spots.forEach((p, i) => expect(curves.map((c) => far(c, p)).indexOf(Math.min(...curves.map((c) => far(c, p))))).toBe(i))
  })

  it('copes with links that have no words, and with cards that touch', () => {
    const { top } = pair(460, 0)
    expect(fanLayout(top, [{ w: 0, h: 0 }, says[1]]).spots).toHaveLength(2)
    const point: Curve = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }]
    for (const p of fanLayout(point, says).spots) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true)
  })
})
