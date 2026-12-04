import { describe, expect, it } from 'vitest'
import { CARD_MIN, EDGE_GAP, placeNew, readPinned, settleRect } from './pinnedCards'

const screen = { w: 1600, h: 900 }

describe('placeNew', () => {
  it('cascades new cards down and left from the top right', () => {
    const first = placeNew(0, screen)
    const second = placeNew(1, screen)
    expect(second.x).toBeLessThan(first.x)
    expect(second.y).toBeGreaterThan(first.y)
    expect(first.x + first.w).toBeLessThanOrEqual(screen.w)
  })

  it('fits a short window', () => {
    const r = placeNew(0, { w: 800, h: 300 })
    expect(r.y + r.h).toBeLessThanOrEqual(300)
  })
})

describe('settleRect', () => {
  it('keeps a card on screen and snaps it to a near edge', () => {
    expect(settleRect({ x: -50, y: 300, w: 300, h: 400 }, screen).x).toBe(EDGE_GAP)
    expect(settleRect({ x: 1600 - 300 - 20, y: 300, w: 300, h: 400 }, screen).x).toBe(1600 - 300 - EDGE_GAP)
    expect(settleRect({ x: 600, y: 300, w: 300, h: 400 }, screen)).toEqual({ x: 600, y: 300, w: 300, h: 400 })
  })

  it('never shrinks below the minimum or grows past the window', () => {
    const tiny = settleRect({ x: 100, y: 100, w: 10, h: 10 }, screen)
    expect([tiny.w, tiny.h]).toEqual([CARD_MIN.w, CARD_MIN.h])
    expect(settleRect({ x: 0, y: 0, w: 5000, h: 5000 }, screen).w).toBe(1600 - 2 * EDGE_GAP)
  })
})

describe('readPinned', () => {
  it('keeps well-formed cards and drops the rest', () => {
    const raw = JSON.stringify([{ entryId: 'a', x: 1, y: 2, w: 300, h: 400 }, { entryId: 'b', x: 'no' }, null])
    expect(readPinned(raw)).toEqual([{ entryId: 'a', x: 1, y: 2, w: 300, h: 400, collapsed: false }])
    expect(readPinned('{broken')).toEqual([])
    expect(readPinned(null)).toEqual([])
  })
})
