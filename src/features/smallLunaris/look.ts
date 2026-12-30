/**
 * How small Lunaris looks at any moment, worked out from the time and what's
 * happened. Nothing is drawn or kept here (SmallLunaris.tsx does that), so it
 * can be tested without a picture. The method is Nocturne's
 * (docs/pixel-mascots.md there): never on a fixed beat, and short.
 */

/** Her heads: the first four are in each outfit's picture, the rest in lunaris-faces.webp, in its order. */
export const HEAD = { awake: 0, asleep: 1, happy: 2, flick: 3, surprised: 4, pout: 6, hum: 7, wink: 9, blep: 10, shy: 11, smug: 17, starry: 19 } as const

/** What she looks like: which tail, legs and head to draw, and how many dots lower the head is. */
export interface Look {
  /** 0 to 4, from one side to the other. */
  tail: number
  /** 0 still, 1 and 2 one of them kicking. */
  legs: number
  head: number
  nod: number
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
  /** When she last woke up. */
  woke: number
  /** When today's word goal was reached. */
  goal: number
  /** The companion is working on an answer. */
  thinking: boolean
}

/** She dozes off when nothing's happened for this long. */
export const DOZE_AFTER = 120_000
/** Clicks closer together than this are in a row. */
export const POKE_GAP = 4000

/** Nothing has happened yet, except that somebody is here. */
export const newLife = (now: number): Life => ({ seen: now, typed: -Infinity, paragraph: -Infinity, poked: -Infinity, pokes: 0, carried: null, putDown: -Infinity, woke: -Infinity, goal: -Infinity, thinking: false })

/** Whether she's dozing. */
export const asleep = (life: Life, now: number): boolean => !life.thinking && life.carried === null && now - life.seen > DOZE_AFTER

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

const POKED = [HEAD.happy, HEAD.wink, HEAD.blep, HEAD.shy, HEAD.pout]

/** Her face, before blinking. */
function face(life: Life, ms: number): number {
  if (life.carried !== null) return ms - life.carried > 4500 ? HEAD.pout : HEAD.surprised
  if (ms - life.goal < 6000) return HEAD.starry
  if (ms - life.poked < 1400) return POKED[Math.min(life.pokes, POKED.length) - 1] ?? HEAD.happy
  if (ms - life.putDown < 1400) return HEAD.smug
  if (ms - life.woke < 400) return HEAD.surprised
  if (ms - life.woke < 1800) return HEAD.happy
  if (life.thinking) return HEAD.hum
  if (ms - life.paragraph < 900) return HEAD.happy
  return HEAD.awake
}

/**
 * How she looks now.
 * @param still hold her tail, legs and head still (the system asks for less motion); her face still changes.
 */
export function look(life: Life, ms: number, still = false): Look {
  if (asleep(life, ms)) return { tail: 2, legs: 0, head: HEAD.asleep, nod: still ? 0 : 2 }
  const t = ms / 1000
  let head = face(life, ms)
  if (head === HEAD.awake) head = now(t, 4.3, 0.16, 1) ? HEAD.asleep : now(t, 11, 0.3, 2) ? HEAD.flick : HEAD.awake
  if (still) return { tail: 2, legs: 0, head, nod: 0 }
  const goal = ms - life.goal < 6000
  const kick = goal || life.carried !== null ? 1 + (Math.floor(ms / 260) % 2) : now(t, 9, 0.4, 3) ? 1 : now(t, 13, 0.4, 4) ? 2 : 0
  // Slower while the writer types: she's at the edge of what they see.
  const sway = ms - life.typed < 5000 ? 6 : 4
  return { tail: Math.round(2 + 2 * Math.sin((t / sway) * Math.PI * 2)), legs: kick, head, nod: ms - life.paragraph < 160 || (goal && Math.floor(ms / 300) % 2 === 0) ? 1 : 0 }
}
