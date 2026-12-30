import { useReactFlow, type FitViewOptions } from '@xyflow/react'
import { useCallback, useEffect, useRef } from 'react'
import type { Id } from '@/domain/types'
import { systemReducesMotion, usePrefsStore } from '@/ui'
import { besideOf, inset, overlaps } from './beside'
import { usePanelPlace } from './panelPlace'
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
/** The room the panel keeps from the canvas's edges, and how much height to have for it under where it opens. */
const EDGE = 12
const HEIGHT = 560

/** Open the panel beside a card. False when the card isn't all in view, or neither side has room. */
function openBeside(card: Area, canvas: Area): boolean {
  const room = inset(canvas, EDGE)
  const inView = card.x >= canvas.x && card.y >= canvas.y && card.x + card.w <= canvas.x + canvas.w && card.y + card.h <= canvas.y + canvas.h
  const { entryPanelWidth: w, entryPanelHeight: h } = usePrefsStore.getState()
  const spot = inView ? besideOf(card, { w, h: Math.min(h ?? HEIGHT, room.h) }, room) : null
  if (spot) usePanelPlace.setState({ place: { side: spot.side, x: spot.side === 'right' ? spot.x - canvas.x : canvas.x + canvas.w - spot.x - w, y: spot.y - canvas.y } })
  return !!spot
}

/**
 * Open an entry's panel beside its card. A panel that's open and leaves the
 * card in sight stays where it is, and so does one a link was followed in
 * (`stay`). Where the card would be covered or is off the edge, the canvas
 * slides just enough to show it.
 *
 * To be called where a card is opened from the canvas or from another's panel,
 * rather than whenever an entry shows: going back to a place restores its own
 * view, and jumping to a card frames it (see `framing`).
 */
export function useRevealCard(): (id: Id, stay?: boolean) => void {
  const flow = useReactFlow()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return useCallback(
    (id, stay = false) => {
      clearTimeout(timer.current)
      if (!stay) {
        const canvas = areaOf(CANVAS)
        const card = areaOf(`.react-flow__node[data-id="${CSS.escape(id)}"]`)
        const panel = areaOf(PANEL)
        if (canvas && card && !(panel && !overlaps(card, panel)) && !openBeside(card, canvas)) usePanelPlace.setState({ place: null })
      }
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

/** How to frame a card that's been jumped to: with its panel at the canvas's right side, in the part that leaves clear. */
export function framing(): Pick<FitViewOptions, 'padding'> {
  const canvas = areaOf(CANVAS)
  const panel = areaOf(PANEL)
  usePanelPlace.setState({ place: null })
  const taken = canvas ? besidePanel(canvas, panel && { ...panel, x: canvas.x + canvas.w - EDGE - panel.w }) : 0
  return taken ? { padding: { top: '5%', bottom: '5%', left: '5%', right: `${Math.round(taken)}px` } } : {}
}
