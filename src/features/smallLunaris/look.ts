/**
 * What small Lunaris is doing at any moment, worked out from the time and
 * what's happened. Nothing is drawn here (SmallLunaris.tsx does that), so it
 * can be tested without a picture. The method, and most of what she does, is
 * Nocturne's (app/src/luna/sitting.ts and perch.ts there): never on a fixed
 * beat, and short.
 */

/** Her heads: the first four are in the pajamas' picture, the rest in lunaris-faces.webp, in its order. */
export const HEAD = { awake: 0, asleep: 1, happy: 2, flick: 3, surprised: 4, pout: 6, hum: 7, wink: 9, blep: 10, shy: 11, smug: 17, starry: 19 } as const

/** What's on her feet. */
export type Feet = 'socks' | 'bare'

/** What to draw. */
export interface Look {
  /** Parts from pajamas.json, the farthest back first. Those that start with `=` stay where they are when she's drawn higher, and `@6` is 6 dots lower. */
  parts: string[]
  /** Her head, over the rest; null when it's in the picture already. */
  head: number | null
  /** How many dots lower the head is. */
  nod: number
  /** How many dots higher all of her is: on her knees she's on the edge, not hanging from it. */
  up: number
  /** Lying down, which takes up more room. */
  lying: boolean
}

/** What's happened, and when (ms, on the clock `look` is asked with). */
export interface Life {
  /** The last sign of the writer: a key, the mouse, a click on her. */
  seen: number
  typed: number
  /** The last Enter: a paragraph done. */
  paragraph: number
  /** The last click on her, and how many in a row. */
  poked: number
  pokes: number
  /** Being carried since, or null. */
  carried: number | null
  putDown: number
  /** When she last woke up, and whether she'd been lying down. */
  woke: number
  lay: boolean
  /** When today's word goal was reached. */
  goal: number
  /** The companion is working on an answer. */
  thinking: boolean
  /** What's on her feet, what should be, and since when she's been changing. */
  feet: Feet
  wants: Feet
  changing: number | null
  /** A click had her pull her knees up. */
  hugs: boolean
  /** The mouse needs what her feet are in front of. */
  near: boolean
  /** How far she is on the way to another pose: 4 is hugging her knees, -4 kneeling, 0 sitting. And when the next step is due. */
  pose: number
  due: number
  /** When she last stretched, and when she'd like to again. */
  stretched: number
  stretches: number
  /** There's room to lie down. */
  room: boolean
}

/** She dozes off when nothing's happened for this long. */
export const DOZE_AFTER = 120_000
/** Clicks closer together than this are in a row. */
export const POKE_GAP = 4000
/** How many dots higher she is on her knees. */
const KNEELS_UP = 13
/** After this long asleep she doesn't even dream, so nothing's drawn. */
const DEEP = 600_000

/** Nothing has happened yet, except that somebody is here. */
export const newLife = (now: number, feet: Feet = 'socks'): Life => ({ seen: now, typed: -Infinity, paragraph: -Infinity, poked: -Infinity, pokes: 0, carried: null, putDown: -Infinity, woke: -Infinity, lay: false, goal: -Infinity, thinking: false, feet, wants: feet, changing: null, hugs: false, near: false, pose: 0, due: 0, stretched: -Infinity, stretches: now + 300_000, room: true })

/** Whether she's asleep, or on her way there. */
export const asleep = (life: Life, now: number): boolean => !life.thinking && life.carried === null && life.changing === null && now - life.seen > DOZE_AFTER

/** Always the same for the same number, between 0 and 1. */
const dice = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
/** Something short, once in every `every` seconds, at a moment nobody would expect. */
const now = (t: number, every: number, long: number, salt: number) => {
  const n = Math.floor(t / every)
  const u = t - n * every - dice(n * 7 + salt) * (every - long)
  return u >= 0 && u < long
}

/** One moment of something she does from beginning to end: a picture, for how many ms, and her tail or her head and its nod. */
type Step = { parts: string[]; ms: number; tail?: number; head?: number | null; nod?: number }
const long = (steps: Step[]) => steps.reduce((n, s) => n + s.ms, 0)
const at = (steps: Step[], ms: number): Step | undefined => {
  for (const s of steps) {
    if (ms < s.ms) return s
    ms -= s.ms
  }
  return undefined
}

const step = (parts: string, ms: number, head: number = HEAD.awake, nod = 0): Step => ({ parts: parts.split(' + '), ms, head, nod })
/** The sock in her hand comes down on the other one. */
const DROPS = [0, 1, 3, 6].map((down) => step(`=pile 1 + holds + =held sock@${down}`, 45, HEAD.happy))
const SOCKS_OFF: Step[] = [
  step('socks hug 1', 90, HEAD.awake, 2), step('socks hug 2', 260), step('one sock', 480, HEAD.awake, 1), step('=pile 1 + other sock', 480, HEAD.awake, 1),
  step('=pile 1 + holds + =held sock', 520, HEAD.happy), ...DROPS, step('=pile 2 + holds', 160, HEAD.happy), step('=pile 2 + bare hug 2', 460, HEAD.happy), step('=pile 2 + bare hug 1', 90, HEAD.awake, 2),
]
const SOCKS_ON: Step[] = [
  step('=pile 2 + bare hug 1', 90, HEAD.awake, 2), step('=pile 2 + bare hug 2', 260), step('=pile 2 + holds', 220, HEAD.awake, 1), step('=pile 1 + holds + =held sock', 420),
  step('=pile 1 + other sock', 480, HEAD.awake, 1), step('one sock', 480, HEAD.awake, 1), step('socks hug 2', 420, HEAD.happy), step('socks hug 1', 90, HEAD.awake, 2),
]
/** How she gets her socks off, or on again. */
export const changes = (to: Feet): Step[] => (to === 'bare' ? SOCKS_OFF : SOCKS_ON)

const up = (name: string, ms: number, tail: number): Step => ({ parts: [name], ms, tail, head: null })
const quiver = (a: string, b: string, n: number) => Array.from({ length: n }, () => [up(b, 90, 4), up(a, 90, 3)]).flat()
const STRETCH: Step[] = [up('stretch 2', 260, 2), up('rises', 90, 2), up('stretch 1', 420, 3), ...quiver('stretch 1', 'higher', 4), up('stretch 1', 160, 3), up('stretch 3', 1100, 3), up('stretch 1', 170, 2), up('rises', 90, 1), up('stretch 2', 200, 2)]
const YAWN = 1400
/** Getting up again: still drowsy, then an eye to rub, then a stretch. */
const DROWSY = 900
const RUBS: Step[] = [up('stretch 4', 700, 1), up('stretch 2', 260, 0), up('stretch 4', 500, 1), ...STRETCH]

/** What her tail and ears do while she dreams: mostly nothing. */
function dream(t: number): { tail: number; flick: boolean } {
  const LONG = 6
  const n = Math.floor(t / LONG)
  const u = t - n * LONG - dice(n * 5 + 3) * 3
  const over = n % 5 === 4
  const right = Math.floor(n / 5) % 2 === 1
  const side = (k: number) => (right ? 8 - k : k)
  if (u < 0) return { tail: side(1), flick: false }
  if (over) return { tail: side([2, 3, 4, 5, 6, 7][Math.floor(u / 0.17)] ?? 7), flick: false }
  if (dice(n * 7 + 2) < 0.65) return { tail: side([2, 3, 2, 1, 0, 0][Math.floor(u / 0.11)] ?? 1), flick: false }
  return { tail: side(1), flick: u < 0.12 || (u > 0.24 && u < 0.36) }
}

const POKED = [HEAD.happy, HEAD.wink, HEAD.blep, HEAD.shy, HEAD.pout]
const GOAL = 6000
/** Both feet in the air. */
const CHEER: Step[] = [...[1, 2].map((i) => step(`hug ${i}`, 80)), ...[0, 1, 2].flatMap(() => [step('kick', 420), step('hug 2', 160, HEAD.awake, 1)]), step('hug 1', 80)]

/** Her face, before blinking. */
function face(life: Life, ms: number): number {
  if (life.carried !== null) return ms - life.carried > 4500 ? HEAD.pout : HEAD.surprised
  if (ms - life.goal < GOAL) return HEAD.starry
  if (ms - life.poked < 1400) return POKED[Math.min(life.pokes, POKED.length) - 1] ?? HEAD.happy
  if (ms - life.putDown < 1400) return HEAD.smug
  if (!life.lay && ms - life.woke < 400) return HEAD.surprised
  if (!life.lay && ms - life.woke < 1800) return HEAD.happy
  if (life.thinking) return HEAD.hum
  if (ms - life.paragraph < 900) return HEAD.happy
  return HEAD.awake
}

/** Whether nothing else has her attention, so she can take her time. */
const idle = (life: Life) => life.pose === 0 && !life.hugs && !life.near && life.carried === null && life.changing === null && life.wants === life.feet

/**
 * Moves her along: a step closer to the pose she's going for, a change of
 * socks that's begun or done, a stretch that's due. Asked before every look.
 * @param still no moving around (the system asks for less motion): she's just there.
 */
export function live(life: Life, ms: number, still = false): void {
  const sleeps = asleep(life, ms)
  if (life.changing !== null && ms - life.changing >= long(changes(life.wants))) {
    life.feet = life.wants
    life.changing = null
  }
  if (still && life.changing === null) life.feet = life.wants
  const change = life.feet !== life.wants && !sleeps && life.carried === null
  const to = change || life.carried !== null ? 0 : life.near && !sleeps ? -4 : (sleeps ? !life.room : life.hugs) ? 4 : 0
  if (still) life.pose = to
  else if (life.pose !== to && life.changing === null && ms >= life.due) {
    life.pose += Math.sign(to - life.pose)
    // From one pose to the other she doesn't sit down in between.
    if (!life.pose && to) life.pose = Math.sign(to)
    // Quick out of the mouse's way, and slow when she's sleepy.
    life.due = ms + (sleeps ? 130 : to < 0 ? 50 : 70)
  }
  if (change && life.pose === 0 && life.changing === null) life.changing = ms
  if (!still && !sleeps && ms > life.stretches) {
    if (idle(life) && !life.thinking && ms - life.typed > 3000 && ms - life.woke > 20_000) life.stretched = ms
    life.stretches = ms + (life.stretched === ms ? 240_000 + dice(ms) * 240_000 : 5000)
  }
}

/** Somebody's there. Gives true if that woke her up. */
export function see(life: Life, ms: number): boolean {
  const slept = asleep(life, ms)
  if (slept) {
    life.woke = ms
    // Only if she'd got as far as lying down.
    life.lay = life.room && life.pose === 0 && ms - life.seen - DOZE_AFTER > long(STRETCH)
  }
  life.seen = ms
  return slept
}

/** How she looks now. Call `live` first. */
export function look(life: Life, ms: number, still = false): Look {
  const { feet } = life
  const t = ms / 1000
  const pile = feet === 'bare' ? ['=pile 2'] : []
  // Slower while the writer types: she's at the edge of what they see.
  const sway = ms - life.typed < 5000 ? 6 : 4
  const tail = still ? 2 : Math.round(2 + 2 * Math.sin((t / sway) * Math.PI * 2))
  const own = (n: string) => (/^(=|one sock|other sock|holds)/.test(n) ? n : `${feet} ${n}`)
  /** Something with its own head and a tail that hangs freely. */
  const air = (s: Step): Look => ({ parts: [`only tail ${s.tail ?? 2}`, ...pile, ...s.parts.map(own)], head: null, nod: 0, up: 0, lying: false })
  const lies = (name: string, n: number): Look => ({ parts: [...(feet === 'bare' ? ['pile behind'] : []), `${feet} lies`, `lying tail ${n}`, `${feet} ${name}`], head: null, nod: 0, up: 0, lying: true })

  if (life.changing !== null) {
    const s = at(changes(life.wants), ms - life.changing)
    // Those say whose feet they are, and where her socks lie.
    if (s) return { parts: [`tail ${tail}`, ...s.parts], head: s.head ?? HEAD.awake, nod: s.nod ?? 0, up: 0, lying: false }
  }

  const sleeps = asleep(life, ms)
  if (sleeps && life.room) {
    if (still) return lies('sleeps', 1)
    const u = ms - life.seen - DOZE_AFTER
    const first = life.pose === 0 ? at(STRETCH, u) : undefined
    if (first) return air(first)
    if (life.pose === 0) {
      const v = u - long(STRETCH)
      if (v < YAWN) return lies('drowsy', 1)
      const d = v > DEEP ? { tail: 1, flick: false } : dream((v - YAWN) / 1000)
      return lies(d.flick ? 'sleeps flick' : 'sleeps', d.tail)
    }
  }
  if (!still && !sleeps && idle(life)) {
    const u = ms - life.woke
    if (life.lay && ms - life.poked > 1400) {
      if (u < DROWSY) return lies('drowsy', 1)
      const s = at(RUBS, u - DROWSY)
      if (s) return air(s)
    }
    const s = ms - life.poked > 1400 && ms - life.goal > GOAL ? at(STRETCH, ms - life.stretched) : undefined
    if (s) return air(s)
  }

  let head = sleeps ? HEAD.asleep : face(life, ms)
  if (head === HEAD.awake) head = now(t, 4.3, 0.16, 1) ? HEAD.asleep : now(t, 11, 0.3, 2) ? HEAD.flick : HEAD.awake
  const goal = ms - life.goal < GOAL
  const cheer = goal && !still && idle(life) ? at(CHEER, ms - life.goal) : undefined
  if (cheer) return { parts: [`tail ${tail}`, ...pile, ...cheer.parts.map(own)], head, nod: cheer.nod ?? 0, up: 0, lying: false }

  const nods = still ? 0 : sleeps ? 2 : ms - life.paragraph < 160 || (goal && Math.floor(ms / 300) % 2 === 0) ? 1 : 0
  if (life.pose) {
    const n = Math.abs(life.pose)
    return { parts: [sleeps ? 'tail 2' : `tail ${tail}`, ...pile, own(`${life.pose > 0 ? 'hug' : 'kneel'} ${n}`)], head, nod: n < 4 ? [2, 1, 0][n - 1] : nods, up: life.pose < -1 ? KNEELS_UP : 0, lying: false }
  }
  const kick = still ? 0 : goal || life.carried !== null ? 1 + (Math.floor(ms / 260) % 2) : now(t, 9, 0.4, 3) ? 1 : now(t, 13, 0.4, 4) ? 2 : 0
  // Her socks stay where they are while she's carried.
  return { parts: [`tail ${tail}`, ...(life.carried === null ? pile : []), own(['legs', 'kicks left', 'kicks right'][kick]), own('body')], head, nod: nods, up: 0, lying: false }
}

/** How long until she may look different, in ms: a few times a second while she's awake, seldom while she sleeps, and 0 for not until something happens. */
export function rest(life: Life, ms: number, still = false): number {
  if (!asleep(life, ms)) return life.pose && life.pose !== 4 && life.pose !== -4 ? 30 : life.changing !== null ? 40 : 90
  if (still) return 0
  const u = ms - life.seen - DOZE_AFTER
  return u > DEEP + 20_000 ? 0 : 90
}
