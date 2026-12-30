import { describe, expect, it } from 'vitest'
import { besidePanel, revealShift, type Area } from './reveal'

const canvas: Area = { x: 300, y: 40, w: 900, h: 860 }
const panel: Area = { x: 868, y: 52, w: 320, h: 500 }
const after = (card: Area, p: Area | null = panel) => {
  const { dx, dy } = revealShift(card, canvas, p)
  return { ...card, x: card.x + dx, y: card.y + dy }
}

describe('revealShift', () => {
  it('leaves a card that can be seen where it is', () => {
    expect(revealShift({ x: 500, y: 300, w: 180, h: 50 }, canvas, panel)).toEqual({ dx: 0, dy: 0 })
    // Under a short panel, still in the clear.
    expect(revealShift({ x: 950, y: 700, w: 180, h: 50 }, canvas, panel)).toEqual({ dx: 0, dy: 0 })
  })

  it('slides a covered card out to the left of the panel', () => {
    const card = after({ x: 950, y: 200, w: 180, h: 50 })
    expect(card).toMatchObject({ x: 868 - 18 - 180, y: 200 })
  })

  it('brings in a card off the edge, clear of the panel', () => {
    expect(after({ x: 100, y: 1200, w: 180, h: 50 })).toMatchObject({ x: 318, y: 832 })
    expect(after({ x: 1500, y: 200, w: 180, h: 50 })).toMatchObject({ x: 670, y: 200 })
    expect(after({ x: 1500, y: 200, w: 180, h: 50 }, null)).toMatchObject({ x: 1002, y: 200 })
  })

  it('slides a card out past the right of a panel at the left', () => {
    expect(after({ x: 400, y: 200, w: 180, h: 50 }, { ...panel, x: 340 }).x).toBe(340 + 320 + 18)
  })

  it('goes below a short panel when there is no room beside it', () => {
    const narrow: Area = { x: 0, y: 0, w: 400, h: 900 }
    const wide: Area = { x: 68, y: 12, w: 320, h: 400 }
    const { dx, dy } = revealShift({ x: 100, y: 100, w: 180, h: 50 }, narrow, wide)
    expect({ dx, dy }).toEqual({ dx: 0, dy: 330 })
  })

  it('shows what it can of a card too big for the room', () => {
    const tall: Area = { ...panel, h: 836 }
    expect(after({ x: 700, y: 200, w: 700, h: 200 }, tall).x).toBe(318)
  })
})

describe('besidePanel', () => {
  it('leaves out what the panel covers, up to the edge', () => {
    expect(besidePanel(canvas, panel)).toBe(1200 - 868 + 18)
    expect(besidePanel(canvas, null)).toBe(0)
  })

  it('uses the whole canvas when the panel leaves too little of it', () => {
    expect(besidePanel({ x: 0, y: 0, w: 560, h: 900 }, { x: 228, y: 12, w: 320, h: 400 })).toBe(0)
  })
})
