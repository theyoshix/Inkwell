/** Where small Lunaris sits, and what she has on her feet. */
import { localDay } from '@/features/stats/stats'
import type { SmallLunarisFeet, SmallLunarisSpot } from '@/ui'

/**
 * Her picture, in dots: its size, and the box she fills in it (the row she
 * sits on is 143). Her socks, when they're off, are to the left of it, and lying
 * down she's wider than it on both sides.
 */
export const PICTURE = { wide: 144, high: 194, seat: 143, box: { left: -13, top: 36, right: 138, bottom: 191 }, lying: { left: -22, right: 158 }, legs: { left: 4, right: 72 } } as const
/** The window, in px, and how many screen pixels one of those is. */
export type Screen = { width: number; height: number; ratio: number }
type Corner = { left: number; top: number }

/** One dot in px. Always whole screen pixels, or her dots come out uneven and blurry. */
export const dotOf = (win: Screen) => Math.max(1, Math.round(win.ratio * 1.34)) / win.ratio

/** Where the picture's top left corner goes for a place the writer chose, kept inside the window. */
export function placed(spot: SmallLunarisSpot, win: Screen): Corner {
  const dot = dotOf(win)
  const left = spot.side === 'left' ? spot.x : win.width - spot.x - PICTURE.wide * dot
  return inWindow({ left, top: win.height - spot.up - PICTURE.high * dot }, win)
}

/** A corner moved so all of her is in the window, on a whole screen pixel. */
export function inWindow(at: Corner, win: Screen): Corner {
  const { box } = PICTURE
  const dot = dotOf(win)
  const whole = (px: number) => Math.round(px * win.ratio) / win.ratio
  return {
    left: whole(Math.max(-box.left * dot, Math.min(win.width - box.right * dot, at.left))),
    top: whole(Math.max(40 - box.top * dot, Math.min(win.height - box.bottom * dot, at.top))),
  }
}

/** A corner as a place to keep: from the nearer side and from below, so it holds when the window changes size. */
export function spotOf(at: Corner, win: Screen): SmallLunarisSpot {
  const dot = dotOf(win)
  const right = win.width - at.left - PICTURE.wide * dot
  const up = win.height - at.top - PICTURE.high * dot
  return at.left <= right ? { side: 'left', x: at.left, up } : { side: 'right', x: right, up }
}

/** The strip with the word count, under the chapters: its left and right, and its top line. */
export type Strip = { left: number; right: number; top: number }

/**
 * Where she sits until she's carried off: on the word count's top line, at its
 * left (smallLunaris.css makes the strip tall enough for her feet), or at the
 * window's foot while the chapters aren't showing.
 * @param rail the rail's right edge, in px.
 */
export function homeSpot(strip: Strip | null, rail: number, win: Screen): Corner {
  const dot = dotOf(win)
  return inWindow(strip ? { left: strip.left + 4 - PICTURE.box.left * dot, top: strip.top + 1 - PICTURE.seat * dot } : { left: rail + 12, top: win.height }, win)
}

/**
 * How far the picture's left moves for her to lie down in the window, or on the
 * word count if that's where she sits. Null when that's too narrow.
 */
export function liesAt(left: number, strip: Strip | null, win: Screen): number | null {
  const dot = dotOf(win)
  const { lying } = PICTURE
  const wide = (lying.right - lying.left) * dot
  const [from, to] = strip ? [strip.left, strip.right] : [0, win.width]
  // A dot or two over the edge is fine.
  if (wide > to - from + 4) return null
  const at = Math.max(from - lying.left * dot, Math.min(to - lying.right * dot, left))
  return Math.round(at * win.ratio) / win.ratio
}

/** Whether a point, or a box, is in front of or close to her feet and legs. */
export function byHerFeet(box: { left: number; right: number; top: number; bottom: number }, at: Corner, win: Screen): boolean {
  const dot = dotOf(win)
  const { legs, seat, high } = PICTURE
  return box.right > at.left + legs.left * dot - 12 && box.left < at.left + legs.right * dot + 12 && box.bottom > at.top + seat * dot && box.top < at.top + high * dot + 12
}

/** Whether she's been put down on the word count's top line, or close enough to mean it. */
export function onStrip(at: Corner, strip: Strip, win: Screen): boolean {
  const dot = dotOf(win)
  const middle = at.left + (PICTURE.wide / 2) * dot
  // The strip is lower while she isn't on it, and her feet may keep her from getting all the way down.
  const reach = Math.max(20, strip.top - (win.height - (PICTURE.box.bottom - PICTURE.seat) * dot) + 20)
  return middle > strip.left && middle < strip.right && Math.abs(at.top + PICTURE.seat * dot - strip.top) < reach
}

/** Socks or bare feet today: what the writer chose, or one or the other by the day. */
export function feetOn(feet: SmallLunarisFeet, now: Date): 'socks' | 'bare' {
  if (feet !== 'either') return feet
  const day = [...localDay(now)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
  return day % 2 ? 'socks' : 'bare'
}
