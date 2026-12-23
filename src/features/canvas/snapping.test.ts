import { describe, expect, it } from 'vitest'
import { boxAround, snapBox } from './snapping'

const other = { x: 0, y: 0, w: 200, h: 120 }

describe('snapBox', () => {
  it('lines up centres, so a link between cards of different heights is straight', () => {
    const snap = snapBox({ x: 400, y: 35, w: 180, h: 54 }, [other], 8)
    expect(snap).toMatchObject({ dx: 0, dy: -2 })
    expect(snap.guides).toEqual([{ axis: 'y', at: 60, from: 0, to: 580 }])
  })

  it('takes a centre in reach over a closer edge', () => {
    // Tops are 1 apart, centres 6.
    expect(snapBox({ x: 400, y: 1, w: 180, h: 106 }, [other], 8).dy).toBe(6)
  })

  it('lines up matching edges when no centre is near', () => {
    const snap = snapBox({ x: 3, y: 300, w: 80, h: 50 }, [other], 8)
    expect(snap).toMatchObject({ dx: -3, dy: 0 })
    expect(snap.guides).toEqual([{ axis: 'x', at: 0, from: 0, to: 350 }])
  })

  it('snaps both ways at once, to different cards', () => {
    const snap = snapBox({ x: 402, y: 3, w: 200, h: 120 }, [other, { x: 400, y: 500, w: 200, h: 120 }], 8)
    expect(snap).toMatchObject({ dx: -2, dy: -3 })
    expect(snap.guides).toHaveLength(2)
  })

  it('leaves a card alone when nothing is near', () => {
    expect(snapBox({ x: 400, y: 300, w: 180, h: 54 }, [other], 8)).toEqual({ dx: 0, dy: 0, guides: [] })
    expect(snapBox(other, [], 8).guides).toEqual([])
  })
})

it('boxAround covers every box', () => {
  expect(boxAround([other, { x: -50, y: 100, w: 20, h: 100 }])).toEqual({ x: -50, y: 0, w: 250, h: 200 })
})
