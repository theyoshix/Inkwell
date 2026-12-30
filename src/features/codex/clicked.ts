/**
 * What was clicked last, and the room there is for a card: so a floating card
 * opens beside the name, face or button it was asked for from, and never over
 * the companion. Read from the page; the placing itself is in pinnedCards.ts.
 */
import { inset } from '@/features/canvas/beside'
import type { Rect } from './pinnedCards'

/** Older than this, a click isn't what a card is being opened from (a shortcut was). */
const RECENT_MS = 4000
/** What counts as the thing clicked, when it's under the pointer. */
const THINGS = 'button, a, li, [role="menuitem"], .codex-name, .react-flow__node'
/** Wider than this it's a row or a page: beside the pointer will do. */
const WIDEST = 420

let last: { rect: Rect; at: number } | null = null

const rectOf = (el: Element): Rect => {
  const b = el.getBoundingClientRect()
  return { x: b.x, y: b.y, w: b.width, h: b.height }
}

/** Keep track of what's clicked. Returns a function that stops. */
export function watchClicks(): () => void {
  const note = (e: PointerEvent) => {
    const thing = e.target instanceof Element ? e.target.closest(THINGS) : null
    const rect = thing && rectOf(thing)
    last = { rect: rect && rect.w <= WIDEST ? rect : { x: e.clientX - 8, y: e.clientY - 8, w: 16, h: 16 }, at: performance.now() }
  }
  window.addEventListener('pointerdown', note, true)
  return () => window.removeEventListener('pointerdown', note, true)
}

/** Where the last click was, if it was just now. */
export const lastClicked = (): Rect | null => (last && performance.now() - last.at < RECENT_MS ? last.rect : null)

/** The least width worth keeping a card inside the workspace for. */
const LEAST = 360

/** Where a new card may go: over the workspace, else anywhere left of the companion, else the whole window. */
export function cardRoom(): Rect {
  const all: Rect = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }
  const work = document.querySelector('[data-area="workspace"]')
  const companion = document.querySelector('[data-area="companion"]')
  const own = work && rectOf(work)
  if (own && own.w >= LEAST && own.h >= LEAST) return inset(own, 12)
  const left = companion && rectOf(companion).x
  return inset(left && left >= LEAST ? { ...all, w: left } : all, 12)
}
