import { useReactFlow, type FitViewOptions } from '@xyflow/react'
import { useCallback, useEffect, useRef } from 'react'
import type { Id } from '@/domain/types'
import { systemReducesMotion } from '@/ui'
import { besidePanel, revealShift, type Area } from './reveal'

/** Long enough that a double-click's second click still lands on the card. */
const SETTLE_MS = 220

/** Where something on the canvas is, in window pixels. */
function areaOf(selector: string): Area | null {
  const box = document.querySelector(selector)?.getBoundingClientRect()
  return box ? { x: box.x, y: box.y, w: box.width, h: box.height } : null
}

/** The entry panel over the canvas, when one is open. */
const PANEL = '.inspector'
const CANVAS = '.react-flow'

/**
 * Keep an entry's card in sight when its panel opens over the canvas: slides
 * the canvas just enough to bring the card out from under the panel, or in
 * from the edge, and not at all when it can be seen already.
 *
 * To be called where a card is opened from the canvas or from another's panel,
 * rather than whenever an entry shows: going back to a place restores its own
 * view, and jumping to a card frames it (see `framing`).
 */
export function useRevealCard(): (id: Id) => void {
  const flow = useReactFlow()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return useCallback(
    (id) => {
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        const canvas = areaOf(CANVAS)
        const card = areaOf(`.react-flow__node[data-id="${CSS.escape(id)}"]`)
        // Dragging the card or the canvas by now: leave it in the writer's hands.
        if (!canvas || !card || document.querySelector(`${CANVAS} .dragging`)) return
        const { dx, dy } = revealShift(card, canvas, areaOf(PANEL))
        if (dx === 0 && dy === 0) return
        const view = flow.getViewport()
        void flow.setViewport({ ...view, x: view.x + dx, y: view.y + dy }, { duration: systemReducesMotion() ? 0 : 260 })
      }, SETTLE_MS)
    },
    [flow],
  )
}

/** How to frame a card that's been jumped to: in the part of the canvas its panel leaves clear. */
export function framing(): Pick<FitViewOptions, 'padding'> {
  const canvas = areaOf(CANVAS)
  const taken = canvas ? besidePanel(canvas, areaOf(PANEL)) : 0
  return taken ? { padding: { top: '5%', bottom: '5%', left: '5%', right: `${Math.round(taken)}px` } } : {}
}
