import { describe, expect, it } from 'vitest'
import { membersOf, regionAround, REGION_MIN } from './regions'

describe('regionAround', () => {
  it('holds the cards with room around them and above for the label', () => {
    const r = regionAround([{ x: 100, y: 100, w: 200, h: 50 }, { x: 400, y: 300, w: 200, h: 50 }])
    expect(r.x).toBeLessThan(100)
    expect(r.y).toBeLessThan(100 - 20)
    expect(r.x + r.w).toBeGreaterThan(600)
    expect(r.y + r.h).toBeGreaterThan(350)
  })

  it('is never smaller than the minimum', () => {
    const r = regionAround([{ x: 0, y: 0, w: 10, h: 10 }])
    expect(r.w).toBeGreaterThanOrEqual(REGION_MIN.w)
    expect(r.h).toBeGreaterThanOrEqual(REGION_MIN.h)
  })
})

describe('membersOf', () => {
  it('takes cards whose centre is inside, not ones that only overlap', () => {
    const region = { x: 0, y: 0, w: 300, h: 200 }
    const cards = [
      { id: 'in', x: 20, y: 40, w: 200, h: 50 },
      { id: 'edge', x: 250, y: 40, w: 200, h: 50 },
      { id: 'out', x: 400, y: 40, w: 100, h: 50 },
    ]
    expect(membersOf(region, cards)).toEqual(['in'])
  })
})
