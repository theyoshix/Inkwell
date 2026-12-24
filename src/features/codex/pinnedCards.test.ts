import { describe, expect, it } from 'vitest'
import { dropAt, makeWay } from './tabDrag'
import { CARD_MIN, EDGE_GAP, inTabOrder, moveTabBefore, placeNew, readPinned, settleRect, type PinnedCard } from './pinnedCards'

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

describe('tabs', () => {
  const card = (entryId: string, tab?: number, collapsed = true): PinnedCard => ({ entryId, x: 0, y: 0, w: 300, h: 400, collapsed, tab })
  const order = (cards: PinnedCard[]) => inTabOrder(cards).map((c) => c.entryId).join('')

  it('moves before another or to the end, keeping the place of a card that is open', () => {
    const cards = [card('b', 1), card('a', 0), card('d', 3), card('c', 2, false)]
    expect(order(moveTabBefore(cards, 'd', 'a'))).toBe('dabc')
    expect(order(moveTabBefore(cards, 'a', null))).toBe('bcda')
    // Folded before tabs had places: they follow in the order they were saved.
    expect(order(moveTabBefore([card('x'), card('y'), card('z')], 'z', 'y'))).toBe('xzy')
  })

  it('takes a place once it covers half the tab there, and the ones between make way', () => {
    const tabs = [{ x: 0, w: 100 }, { x: 106, w: 60 }, { x: 172, w: 100 }]
    expect(dropAt(tabs, 0, 30)).toBe(0)
    expect(dropAt(tabs, 0, 40)).toBe(1)
    expect(dropAt(tabs, 0, 900)).toBe(2)
    expect(dropAt(tabs, 2, -900)).toBe(0)
    expect([0, 1, 2].map((i) => makeWay(tabs, 2, 1, i))).toEqual([0, 106, 0])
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
