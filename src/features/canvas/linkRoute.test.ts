import { describe, expect, it } from 'vitest'
import { pointAt, type Curve } from './linkFan'
import { routeAround } from './linkRoute'
import type { Box } from './regions'

const card = (x: number, y: number): Box => ({ x, y, w: 200, h: 46 })
/** Four cards in a row, as the canvas starts them. */
const [mira, voss, tam, corin] = [0, 260, 520, 780].map((x) => card(x, 0))
const straight: Curve = [{ x: 200, y: 23 }, { x: 490, y: 23 }, { x: 490, y: 23 }, { x: 780, y: 23 }]
const touches = (curve: Curve, b: Box) =>
  Array.from({ length: 101 }, (_, i) => pointAt(curve, i / 100)).some((p) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h)

describe('routeAround', () => {
  it('leaves a line alone with nothing in its way', () => {
    expect(routeAround(straight, [], [mira, corin])).toBe(straight)
    expect(routeAround(straight, [card(260, 300)], [mira, corin])).toBe(straight)
  })

  it('goes over the cards in between when it may leave from any side', () => {
    expect(touches(straight, voss)).toBe(true)
    const course = routeAround(straight, [voss, tam], [mira, corin])
    expect([voss, tam].some((b) => touches(course, b))).toBe(false)
    // From one card's top to the other's.
    expect([course[0], course[3]]).toEqual([{ x: 100, y: 0 }, { x: 880, y: 0 }])
  })

  it('goes under instead when there are cards close above', () => {
    const above = [card(0, -54), card(260, -54), card(520, -54), card(780, -54)]
    const course = routeAround(straight, [voss, tam, ...above], [mira, corin])
    expect(course[0].y).toBe(46)
    expect([voss, tam, ...above].some((b) => touches(course, b))).toBe(false)
  })

  it('keeps the points the writer chose, and arches between them', () => {
    const course = routeAround(straight, [tam])
    expect([course[0], course[3]]).toEqual([straight[0], straight[3]])
    expect(touches(course, tam)).toBe(false)
  })

  it('goes beside a column', () => {
    const [top, mid, low] = [0, 150, 300].map((y) => card(0, y))
    const down: Curve = [{ x: 100, y: 46 }, { x: 100, y: 173 }, { x: 100, y: 173 }, { x: 100, y: 300 }]
    expect(touches(routeAround(down, [mid], [top, low]), mid)).toBe(false)
  })
})
