/**
 * Where the canvas is looking (React Flow's viewport: pan in CSS px, zoom).
 * The canvas writes it as it moves; Moonfield reads it to shift its star
 * depths a little (parallax). Kept apart from the sky store so a pan doesn't
 * wake the sky's other readers.
 */
import { create } from 'zustand'

/** A canvas viewport. */
export interface CanvasView {
  x: number
  y: number
  zoom: number
}

interface CanvasViewState extends CanvasView {
  setView: (view: CanvasView) => void
}

/** The canvas's current viewport (0, 0, 1 until a canvas reports one). */
export const useCanvasViewStore = create<CanvasViewState>()((set) => ({
  x: 0,
  y: 0,
  zoom: 1,
  setView: ({ x, y, zoom }) => set({ x, y, zoom }),
}))
