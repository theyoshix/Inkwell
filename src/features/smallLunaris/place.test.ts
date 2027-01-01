import { describe, expect, it } from 'vitest'
import { byHerFeet, dotOf, feetOn, homeSpot, inWindow, liesAt, onStrip, PICTURE, placed, spotOf } from './place'

const win = { width: 1440, height: 860, ratio: 1 }

describe('where she sits', () => {
  it('stays by the side she was put at when the window changes size', () => {
    const at = { left: 1200, top: 500 }
    const spot = spotOf(at, win)
    expect(placed(spot, win)).toEqual(at)
    expect(placed(spot, { width: 1000, height: 700, ratio: 1 })).toEqual({ left: 760, top: 340 })
  })

  it('never leaves the window', () => {
    const at = placed({ side: 'left', x: 5000, up: 5000 }, win)
    expect(at.left + PICTURE.box.right).toBeLessThanOrEqual(win.width)
    expect(at.top + PICTURE.box.top).toBeGreaterThanOrEqual(0)
  })

  it('starts on the word count’s top line, or at the window’s foot without one', () => {
    const at = homeSpot({ left: 136, right: 376, top: 800 }, 132, win)
    expect(at.top + PICTURE.seat).toBe(801)
    expect(at.left + PICTURE.box.right).toBeLessThan(376)
    expect(homeSpot(null, 132, win).top + PICTURE.box.bottom).toBe(win.height)
  })

  it('can be put back on that line, even when her feet don’t fit under it yet', () => {
    const live = { width: 2560, height: 1439, ratio: 1.5 }
    const strip = { left: 136, right: 376, top: 1401 }
    const lowest = inWindow({ left: 180, top: 5000 }, live)
    expect(onStrip(lowest, strip, live)).toBe(true)
    expect(onStrip({ left: 180, top: 900 }, strip, live)).toBe(false)
    expect(onStrip({ left: 900, top: lowest.top }, strip, live)).toBe(false)
  })

  it('lies down where that fits, and stays in the window', () => {
    const wide = PICTURE.lying.right - PICTURE.lying.left
    expect(liesAt(500, null, win)).toBe(500)
    expect(liesAt(1400, null, win)).toBe(win.width - PICTURE.lying.right)
    const strip = { left: 136, right: 136 + wide + 10, top: 800 }
    const left = liesAt(153, strip, win) ?? 0
    expect(left + PICTURE.lying.left).toBeGreaterThanOrEqual(strip.left)
    expect(left + PICTURE.lying.right).toBeLessThanOrEqual(strip.right)
    expect(liesAt(153, { ...strip, right: 136 + wide - 10 }, win)).toBeNull()
  })

  it('knows what’s by her feet: below the edge, not beside her', () => {
    const at = { left: 100, top: 400 }
    const point = (x: number, y: number) => byHerFeet({ left: x, right: x, top: y, bottom: y }, at, win)
    expect(point(140, 400 + PICTURE.seat + 20)).toBe(true)
    expect(point(140, 400 + PICTURE.seat - 20)).toBe(false)
    expect(point(230, 400 + PICTURE.seat + 20)).toBe(false)
  })

  it('draws her dots in whole screen pixels, and puts her on one', () => {
    for (const ratio of [1, 1.25, 1.5, 1.75, 2, 3]) {
      const screen = { ...win, ratio }
      expect(Math.abs(dotOf(screen) * ratio - Math.round(dotOf(screen) * ratio))).toBeLessThan(1e-9)
      const at = inWindow({ left: 100.3, top: 200.7 }, screen)
      expect(Math.abs(at.left * ratio - Math.round(at.left * ratio))).toBeLessThan(1e-9)
    }
  })

  it('changes her socks by the day when it’s up to her', () => {
    const days = Array.from({ length: 20 }, (_, i) => feetOn('either', new Date(2027, 0, i + 1)))
    expect(new Set(days).size).toBe(2)
    expect(feetOn('either', new Date(2027, 0, 1, 8))).toBe(feetOn('either', new Date(2027, 0, 1, 22)))
    expect(feetOn('bare', new Date())).toBe('bare')
  })
})
