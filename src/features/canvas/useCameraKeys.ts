import { useEffect } from 'react'
import type { ReactFlowInstance } from '@xyflow/react'
import { useMenuStore, usePrefsStore } from '@/ui'
import { cameraStep, isArrowKey, isCameraKey } from './cameraKeys'

/** How far out the canvas zooms: far enough for Fit to show a long book in Storyline, on one line. */
export const MIN_ZOOM = 0.05
/** How far in (React Flow's own limit). */
const MAX_ZOOM = 2

/** Whether a key press belongs to something else: typing, a menu or dialog, or (for arrows) a focused control. */
function keyIsTaken(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.altKey || e.metaKey) return true
  const t = e.target
  if (t instanceof HTMLElement && (t.isContentEditable || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement)) return true
  if (useMenuStore.getState().open || document.querySelector('[role="dialog"][aria-modal="true"]')) return true
  // Arrows also move focus in lists and other controls: leave them be there (the canvas and its cards are the camera's).
  if (isArrowKey(e.code) && t instanceof HTMLElement && t !== document.body && !t.closest('.react-flow__pane, .react-flow__renderer')) return true
  // On a focused card that's selected, the arrows move the card (the canvas saves it on key-up).
  if (isArrowKey(e.code) && t instanceof HTMLElement && t.matches('.react-flow__node.selected')) return true
  return false
}

/**
 * Hold W A S D or the arrow keys to glide around the canvas, Shift to go
 * faster, Q and E to zoom (see cameraKeys.ts). Off when the preference
 * `canvasKeys` is, and never while typing or with a menu or dialog open.
 * Movement runs per animation frame while a key is held, so it's smooth and
 * the same speed at any frame rate. On a focused card the arrows move the
 * camera too, unless the card is selected: then they move the card (see
 * WorkspaceCanvas's onKeyUp, which saves it).
 */
export function useCameraKeys(flow: ReactFlowInstance<never, never> | Pick<ReactFlowInstance, 'getViewport' | 'setViewport'>) {
  useEffect(() => {
    const held = new Set<string>()
    let fast = false
    let frame = 0
    let last = 0
    let since = 0

    const tick = (now: number) => {
      const seconds = Math.min(0.05, (now - last) / 1000)
      last = now
      const { dx, dy, zoomBy } = cameraStep(held, seconds, fast, (now - since) / 1000)
      const view = flow.getViewport()
      let { x, y, zoom } = view
      x += dx
      y += dy
      if (zoomBy !== 1) {
        // Zoom around the middle of the canvas, so what you're looking at stays put.
        const box = document.querySelector('.react-flow')?.getBoundingClientRect()
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * zoomBy))
        if (box) {
          const cx = box.width / 2
          const cy = box.height / 2
          x = cx - (cx - x) * (next / zoom)
          y = cy - (cy - y) * (next / zoom)
        }
        zoom = next
      }
      void flow.setViewport({ x, y, zoom })
      frame = held.size ? requestAnimationFrame(tick) : 0
    }

    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') fast = true
      if (!isCameraKey(e.code) || !usePrefsStore.getState().canvasKeys || keyIsTaken(e)) return
      e.preventDefault()
      // A card's own key handling (React Flow's) has no part in camera moves. Heard first (capture), the camera keeps them.
      if (e.target instanceof Element && e.target.closest('.react-flow__node')) e.stopPropagation()
      fast = e.shiftKey
      if (held.has(e.code)) return
      if (held.size === 0) since = performance.now()
      held.add(e.code)
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') fast = false
      held.delete(e.code)
    }
    // Switching windows mid-hold never delivers the key-up: let go of everything.
    const release = () => held.clear()

    window.addEventListener('keydown', onDown, true)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onDown, true)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', release)
      cancelAnimationFrame(frame)
    }
  }, [flow])
}
