import { describe, expect, it } from 'vitest'
import { moonPlacement } from './placement'

describe('moonPlacement', () => {
  const ws = { x: 100, y: 50, w: 1000, h: 600 } // r = 84

  it('sits top-right without an arc', () => {
    const m = moonPlacement(ws, { w: 0, h: 0 })
    expect(m.r).toBeCloseTo(84)
    expect(m.x).toBeCloseTo(100 + 1000 - 84 * 1.35)
    expect(m.y).toBeCloseTo(50 + 84 * 1.25)
  })

  it('crosses the box on its arc, highest at the top', () => {
    const rise = moonPlacement(ws, { w: 0, h: 0 }, { progress: 0, altitude: 0 })
    const high = moonPlacement(ws, { w: 0, h: 0 }, { progress: 0.5, altitude: 1 })
    const set = moonPlacement(ws, { w: 0, h: 0 }, { progress: 1, altitude: 0 })
    expect(rise.x).toBeCloseTo(100 + 84 * 1.35)
    expect(set.x).toBeCloseTo(1100 - 84 * 1.35)
    expect(high.x).toBeCloseTo(600)
    expect(high.y).toBeCloseTo(50 + 84 * 1.25)
    expect(rise.y).toBeCloseTo(high.y + 240)
    expect(set.y).toBeCloseTo(rise.y)
  })
})
