import { describe, expect, it } from 'vitest'
import { asleep, DOZE_AFTER, HEAD, live, look, newLife, rest, see, type Life, type Look } from './look'
import partsList from './pajamas.json'

const START = 1_000_000
const life = (patch: Partial<Life> = {}): Life => ({ ...newLife(START), ...patch })
/** Every look over a stretch of time, 20 a second. `during` can have things happen. */
const over = (l: Life, from: number, ms: number, { still = false, during }: { still?: boolean; during?: (ms: number) => void } = {}): Look[] =>
  Array.from({ length: ms / 50 }, (_, i) => {
    const now = from + i * 50
    during?.(now)
    live(l, now, still)
    return look(l, now, still)
  })
const awake = (l: Life) => ({ during: (ms: number) => void see(l, ms) })
/** What her body does, one after the other, without repeats. */
const acts = (seen: Look[]) => seen.map((l) => l.parts.filter((p) => !p.includes('tail') && !p.includes('pile') && !p.includes('sock@') && !p.endsWith(' body') && !p.endsWith(' lies')).join()).filter((p, i, all) => p !== all[i - 1])

describe('small Lunaris', () => {
  it('sways, blinks and kicks now and then while someone’s there', () => {
    const l = life()
    const seen = over(l, START, 60_000, awake(l))
    expect(new Set(seen.map((k) => k.parts[0]))).toEqual(new Set([0, 1, 2, 3, 4].map((n) => `tail ${n}`)))
    const shut = seen.filter((k) => k.head === HEAD.asleep).length / seen.length
    expect(shut).toBeGreaterThan(0.01)
    expect(shut).toBeLessThan(0.08)
    expect(seen.some((k) => k.parts.includes('socks kicks left'))).toBe(true)
  })

  it('stretches, yawns and lies down when nothing happens, and stretches again when someone’s back', () => {
    const l = life()
    const seen = acts(over(l, START + DOZE_AFTER + 50, 60_000))
    expect(seen[0]).toBe('socks stretch 2')
    expect(seen.indexOf('socks drowsy')).toBeGreaterThan(seen.indexOf('socks stretch 3'))
    expect(seen).toContain('socks sleeps')
    // Her tail comes over her hip from behind: on her legs, and under her shirt.
    expect(look(l, START + DOZE_AFTER + 60_000).parts).toEqual(['socks lies', expect.stringMatching(/^lying tail/), expect.stringMatching(/^socks sleeps/)])
    const back = START + DOZE_AFTER + 60_050
    expect(see(l, back)).toBe(true)
    const up = acts(over(l, back, 15_000, awake(l)))
    expect(up.slice(0, 2)).toEqual(['socks drowsy', 'socks stretch 4'])
    expect(up.at(-1)).toMatch(/legs|kicks/)
  })

  it('sleeps with her knees up where there’s no room, and not while an answer’s on its way', () => {
    const l = life({ room: false })
    const end = over(l, START + DOZE_AFTER + 50, 5000).at(-1)
    expect(end).toMatchObject({ parts: ['tail 2', 'socks hug 4'], head: HEAD.asleep, lying: false })
    expect(asleep(life({ thinking: true }), START + DOZE_AFTER + 50)).toBe(false)
  })

  it('draws nothing any more once she’s been asleep for a while', () => {
    expect(rest(life(), START + DOZE_AFTER + 5000)).toBeGreaterThan(0)
    expect(rest(life(), START + DOZE_AFTER + 700_000)).toBe(0)
  })

  it('hugs her knees after a click and lets go after another, one picture at a time', () => {
    const l = life({ hugs: true })
    expect(acts(over(l, START, 1000, awake(l)))).toEqual(['socks legs', 'socks hug 1', 'socks hug 2', 'socks hug 3', 'socks hug 4'].slice(1))
    l.hugs = false
    expect(acts(over(l, START + 1000, 1000, awake(l))).slice(0, 4)).toEqual(['socks hug 3', 'socks hug 2', 'socks hug 1', 'socks legs'])
  })

  it('kneels while the mouse needs what her feet are over, also out of a hug', () => {
    const l = life({ hugs: true })
    over(l, START, 1000, awake(l))
    l.near = true
    const seen = over(l, START + 1000, 1000, awake(l))
    expect(acts(seen)).not.toContain('socks legs')
    expect(seen.at(-1)).toMatchObject({ parts: [expect.stringMatching(/^tail/), 'socks kneel 4'], up: 13 })
  })

  it('takes her socks off and puts them on again', () => {
    const l = life({ hugs: true })
    over(l, START, 1000, awake(l))
    l.wants = 'bare'
    const off = over(l, START + 1000, 6000, awake(l))
    expect(acts(off)).toEqual(expect.arrayContaining(['one sock', 'other sock', 'bare hug 2']))
    expect(l).toMatchObject({ feet: 'bare', changing: null })
    // And she hugs her knees again, next to her socks.
    expect(off.at(-1)?.parts).toEqual([expect.stringMatching(/^tail/), '=pile 2', 'bare hug 4'])
    l.hugs = false
    l.wants = 'socks'
    const on = over(l, START + 7000, 6000, awake(l))
    expect(on.at(-1)?.parts.some((p) => p.includes('pile'))).toBe(false)
    expect(l.feet).toBe('socks')
  })

  it('likes a click, and has had enough by the fifth', () => {
    const at = (pokes: number) => look(life({ poked: START, pokes }), START + 100).head
    expect([1, 2, 3, 4, 5, 9].map(at)).toEqual([HEAD.happy, HEAD.wink, HEAD.blep, HEAD.shy, HEAD.pout, HEAD.pout])
  })

  it('is delighted at the word goal, and kicks', () => {
    const l = life({ goal: START })
    const seen = over(l, START, 5000, awake(l))
    expect(new Set(seen.map((k) => k.head))).toEqual(new Set([HEAD.starry]))
    expect(acts(seen)).toContain('socks kick')
    expect(look(l, START + 7000).head).not.toBe(HEAD.starry)
  })

  it('has a stretch now and then, but not while the writer types', () => {
    const l = life({ seen: START + 290_000 })
    expect(acts(over(l, START + 290_000, 30_000, awake(l)))).toContain('socks stretch 1')
    const busy = life({ seen: START + 290_000 })
    expect(acts(over(busy, START + 290_000, 30_000, { during: (ms) => { see(busy, ms); busy.typed = ms } }))).not.toContain('socks stretch 1')
  })

  it('only changes her face and her pose for people who asked for less motion', () => {
    const l = life({ wants: 'bare', goal: START })
    const seen = over(l, START, 60_000, { still: true, ...awake(l) })
    expect(new Set(seen.map((k) => k.parts.join()))).toEqual(new Set(['tail 2,=pile 2,bare legs,bare body']))
    expect(new Set(seen.map((k) => k.head)).size).toBeGreaterThan(1)
    l.hugs = true
    expect(over(l, START + 60_000, 50, { still: true })[0].parts).toContain('bare hug 4')
    expect(new Set(over(life(), START + DOZE_AFTER + 50, 20_000, { still: true }).map((k) => k.parts.join()))).toEqual(new Set(['socks lies,lying tail 1,socks sleeps']))
  })

  it('has a picture for everything she does', () => {
    const l = life()
    const used = new Set<string>()
    const note = (seen: Look[]) => seen.forEach((k) => k.parts.forEach((p) => used.add(p.replace('=', '').split('@')[0])))
    for (const wants of ['bare', 'socks'] as const) {
      const from = START + (wants === 'socks' ? 1_000_000 : 0)
      l.wants = wants
      note(over(l, from, 20_000, awake(l)))
      l.goal = from + 20_000
      note(over(l, from + 20_000, 10_000, awake(l)))
      l.hugs = true
      note(over(l, from + 30_000, 1000, awake(l)))
      l.hugs = false
      l.near = true
      note(over(l, from + 31_000, 1000, awake(l)))
      l.near = false
      note(over(l, from + 32_000, 300_000))
      note(over(l, from + 332_000, 400_000, awake(l)))
    }
    expect([...used].filter((p) => !(p in partsList))).toEqual([])
    // And nothing was cut for nothing.
    expect(Object.keys(partsList).filter((p) => !used.has(p) && !p.startsWith('head'))).toEqual([])
  })
})
