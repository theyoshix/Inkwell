/** Where the entry panel is over the canvas: beside the card it was opened from, or at the canvas's right side. */
import { create } from 'zustand'

/** A place within the canvas, in px from its near edges: `x` from the left on a card's right side, from the right on its left. */
export interface PanelPlace {
  side: 'left' | 'right'
  x: number
  y: number
}

/** The entry panel's place; null at the canvas's right side, where jumping to a card and going back leave it. */
export const usePanelPlace = create<{ place: PanelPlace | null }>()(() => ({ place: null }))
