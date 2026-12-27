/**
 * How far the canvas's fans of links are open (0 closed, 1 open), moved a
 * frame at a time. One number for the whole canvas: only the lines in a fan
 * read it, so the rest isn't drawn again while they move.
 */
import { create } from 'zustand'
import { usePrefsStore } from '@/ui'
import type { Size } from './linkFan'

interface LinkFanState {
  /** How open the fans are, eased, 0..1. */
  open: number
  /** Measured label sizes by link id (every line in a fan needs all of them). */
  sizes: Record<string, Size>
  setSize: (id: string, size: Size) => void
}

/** The fans' openness, and their labels' sizes. */
export const useLinkFanStore = create<LinkFanState>()((set) => ({
  open: usePrefsStore.getState().canvasLinkFans ? 1 : 0,
  sizes: {},
  setSize: (id, size) =>
    set((s) => {
      const was = s.sizes[id]
      return was && Math.abs(was.w - size.w) < 0.5 && Math.abs(was.h - size.h) < 0.5 ? s : { sizes: { ...s.sizes, [id]: size } }
    }),
}))

/** How long the fans take to open or close, ms. */
export const FAN_TIME = 320

const ease = (p: number) => 1 - (1 - p) ** 3
let progress = 0
let frame = 0

/**
 * Open or close the fans, from wherever they are now (pressing again
 * midway turns them round).
 * @param animate - False puts them there at once (reduced motion).
 */
export function moveFans(open: boolean, animate: boolean): void {
  cancelAnimationFrame(frame)
  const goal = open ? 1 : 0
  const show = () => useLinkFanStore.setState({ open: open ? ease(progress) : 1 - ease(1 - progress) })
  if (!animate) {
    progress = goal
    return show()
  }
  let last = performance.now()
  // Turned round midway: start from the same place on the other curve.
  const now = useLinkFanStore.getState().open
  progress = open ? 1 - Math.cbrt(1 - now) : Math.cbrt(now)
  const tick = (at: number) => {
    const step = Math.max(0, at - last) / FAN_TIME
    last = at
    progress = open ? Math.min(1, progress + step) : Math.max(0, progress - step)
    show()
    if (progress !== goal) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}
