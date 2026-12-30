/**
 * Where something opens: beside what was clicked, inside the room it has.
 * Pure; the canvas's entry panel and floating cards both use it.
 */
import type { Area } from './reveal'

/** The gap kept between what was clicked and what opens beside it. */
const GAP = 16

/** A place beside something, and which side of it that is: `left` also for one under it, against the room's right side. */
export interface Spot {
  side: 'left' | 'right'
  x: number
  y: number
}

/** An area with some of its edge taken off all round. */
export const inset = (a: Area, by: number): Area => ({ x: a.x + by, y: a.y + by, w: a.w - 2 * by, h: a.h - 2 * by })

/** Whether two areas share any space. */
export const overlaps = (a: Area, b: Area): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/**
 * A place for a box beside `from`: on its right with their tops about level;
 * with no room there, under it at the room's right side, so what's to its left
 * (the line a name is in) stays clear; else on its left. Null when none has room.
 * Something clicked outside the room (a list beside it) gets the near edge.
 */
export function besideOf(from: Area, size: { w: number; h: number }, room: Area): Spot | null {
  const end = room.x + room.w - size.w
  if (end < room.x) return null
  const y = Math.max(room.y, Math.min(from.y - GAP, room.y + room.h - size.h))
  const right = Math.max(room.x, from.x + from.w + GAP)
  if (right <= end) return { side: 'right', x: right, y }
  const under = from.y + from.h + GAP
  if (under >= room.y && under + size.h <= room.y + room.h) return { side: 'left', x: end, y: under }
  const left = Math.min(end, from.x - GAP - size.w)
  return left >= room.x ? { side: 'left', x: left, y } : null
}
