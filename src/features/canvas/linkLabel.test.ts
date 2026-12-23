import { getBezierPath, Position } from '@xyflow/react'
import { describe, expect, it } from 'vitest'
import { curveOf, LABEL_GAP, labelSpot } from './linkLabel'

const size = { w: 100, h: 12 }
const curve = (x: number, y: number, from = Position.Right, to = Position.Left) =>
  curveOf(getBezierPath({ sourceX: 0, sourceY: 0, sourcePosition: from, targetX: x, targetY: y, targetPosition: to })[0])!

describe('labelSpot', () => {
  it('sits above a level line, centred on it', () => {
    const spot = labelSpot(curve(300, 0), size)
    expect(spot.x).toBeCloseTo(150)
    expect(spot.y).toBeCloseTo(-(6 + LABEL_GAP))
  })

  it('sits above whichever way the line was drawn', () => {
    expect(labelSpot(curve(-300, 0, Position.Left, Position.Right), size).y).toBeCloseTo(-(6 + LABEL_GAP))
  })

  it('sits to the right of an upright line', () => {
    const spot = labelSpot(curve(0, 300, Position.Bottom, Position.Top), size)
    expect(spot.x).toBeCloseTo(50 + LABEL_GAP)
    expect(spot.y).toBeCloseTo(150)
  })

  it.each([[300, 80], [300, 200], [120, 300], [300, -200], [-200, 150]])('keeps clear of a line that bends (%i, %i)', (x, y) => {
    const c = curve(x, y)
    const spot = labelSpot(c, size)
    for (let i = 0; i <= 200; i++) {
      const t = i / 200
      const at = (k: 'x' | 'y') => (1 - t) ** 3 * c[0][k] + 3 * (1 - t) ** 2 * t * c[1][k] + 3 * (1 - t) * t * t * c[2][k] + t ** 3 * c[3][k]
      expect(Math.abs(at('x') - spot.x) < size.w / 2 && Math.abs(at('y') - spot.y) < size.h / 2).toBe(false)
    }
  })

  it('reads only curves', () => {
    expect(curveOf('M0,0 L10,10')).toBeNull()
    expect(curveOf('M0,-1.5 C1e-7,2 3,4 5,6')?.[1]).toEqual({ x: 1e-7, y: 2 })
  })
})
