import { describe, expect, it } from 'vitest'
import { asleep, DOZE_AFTER, HEAD, look, newLife } from './look'

const START = 1_000_000
const life = (patch = {}) => ({ ...newLife(START), ...patch })
/** Every look over a stretch of time. */
const over = (l: ReturnType<typeof life>, from: number, ms: number, still = false) => Array.from({ length: ms / 50 }, (_, i) => look(l, from + i * 50, still))

describe('small Lunaris', () => {
  it('sways, blinks and kicks now and then while someone’s there', () => {
    const seen = over(life({ seen: START + 60_000 }), START, 60_000)
    expect(new Set(seen.map((l) => l.tail))).toEqual(new Set([0, 1, 2, 3, 4]))
    const shut = seen.filter((l) => l.head === HEAD.asleep).length / seen.length
    expect(shut).toBeGreaterThan(0.01)
    expect(shut).toBeLessThan(0.08)
    expect(seen.some((l) => l.legs > 0)).toBe(true)
  })

  it('dozes when nothing happens, but not while an answer’s on its way', () => {
    const later = START + DOZE_AFTER + 1
    expect(look(life(), later).head).toBe(HEAD.asleep)
    // Nothing moves, so nothing needs drawing.
    expect(new Set(over(life(), later, 5000).map((l) => JSON.stringify(l))).size).toBe(1)
    expect(asleep(life({ thinking: true }), later)).toBe(false)
  })

  it('likes a click, and has had enough by the fifth', () => {
    const at = (pokes: number) => look(life({ poked: START, pokes }), START + 100).head
    expect([1, 2, 3, 4, 5, 9].map(at)).toEqual([HEAD.happy, HEAD.wink, HEAD.blep, HEAD.shy, HEAD.pout, HEAD.pout])
  })

  it('is delighted at the word goal', () => {
    expect(look(life({ goal: START }), START + 3000).head).toBe(HEAD.starry)
    expect(look(life({ goal: START }), START + 7000).head).not.toBe(HEAD.starry)
  })

  it('holds still for people who asked for less motion, except her face', () => {
    const seen = over(life({ seen: START + 60_000, goal: START }), START, 60_000, true)
    expect(new Set(seen.map((l) => `${l.tail},${l.legs},${l.nod}`))).toEqual(new Set(['2,0,0']))
    expect(new Set(seen.map((l) => l.head)).size).toBeGreaterThan(1)
  })
})
