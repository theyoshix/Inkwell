import { describe, expect, it } from 'vitest'
import { moonAngle, moonlightStrength } from './moonlight'

describe('moonlight', () => {
  const panel = { x: 0, y: 0, w: 100, h: 100 } // center (50, 50)

  it("points each panel's gradient at the moon (CSS angles: 0 up, 90 right)", () => {
    expect(moonAngle(panel, { x: 50, y: -100 })).toBe(0) // straight up
    expect(moonAngle(panel, { x: 300, y: 50 })).toBe(90) // right
    expect(moonAngle(panel, { x: 50, y: 300 })).toBe(180) // below
    expect(moonAngle(panel, { x: -200, y: 50 })).toBe(270) // left
    expect(moonAngle(panel, { x: 150, y: -50 })).toBe(45) // up and right: the binder's view of the moon
  })

  it('lights edges most at full moon, a little at new moon', () => {
    expect(moonlightStrength(0)).toBe(0.35)
    expect(moonlightStrength(0.5)).toBe(1)
    expect(moonlightStrength(0.25)).toBeCloseTo(0.68, 2)
  })

  it('dims to starlight while the moon is down', () => {
    expect(moonlightStrength(0.5, 0)).toBe(0.25)
    expect(moonlightStrength(0.5, 0.5)).toBeCloseTo(0.63, 2)
  })
})

describe('limbRotation', () => {
  it('leaves the usual drawing alone and turns a tipped moon', async () => {
    const { limbRotation } = await import('./moonPath')
    expect(limbRotation(0.25, 1.5 * Math.PI)).toBe(0) // waxing, lit right
    expect(limbRotation(0.75, 0.5 * Math.PI)).toBe(0) // waning, lit left
    expect(limbRotation(0.1, Math.PI)).toBe(90) // lit from below: turn the right-lit drawing clockwise
    expect(Math.abs(limbRotation(0.25, 0.5 * Math.PI))).toBe(180) // southern first quarter: mirrored
  })
})
