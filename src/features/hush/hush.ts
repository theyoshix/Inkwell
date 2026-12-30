/**
 * When everything around the page steps back: once the writer has been typing
 * for a moment, until the mouse moves or they've stopped for a while. Worked
 * out here from what happened when, apart from the page (useHush.ts).
 */

/** Typing this long begins it, so fixing one word doesn't. */
export const HUSH_AFTER = 2500
/** A gap this long starts the count again. */
const RUN_GAP = 2000
/** Stopping this long ends it: longer than a pause for the next sentence. */
export const HUSH_ENDS = 12_000
/** How far the mouse has to go (px): a nudged desk isn't wanting something. */
const MOUSE = 12

/** What's happened so far. Times are in ms. */
export interface Hush {
  on: boolean
  /** When this run of typing began, and its last key. */
  began: number
  last: number
  /** How far the mouse has come since the last key. */
  moved: number
}

/** Everything showing, nothing typed. */
export const NOT_HUSHED: Hush = { on: false, began: 0, last: -Infinity, moved: 0 }

/** A key was typed. */
export function typed(h: Hush, now: number): Hush {
  const began = now - h.last > RUN_GAP && !h.on ? now : h.began
  return { on: h.on || now - began >= HUSH_AFTER, began, last: now, moved: 0 }
}

/** The mouse went `by` px. */
export function mouseMoved(h: Hush, by: number): Hush {
  const moved = h.moved + by
  return moved >= MOUSE ? { ...NOT_HUSHED } : { ...h, moved }
}
