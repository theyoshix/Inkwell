import { create } from 'zustand'

interface NameHelperState {
  /** The name helper is open. */
  open: boolean
  /** What "fits" it opened with (a place's or people's name), if anything. */
  fits: string
  /** Open it, optionally for a place or people. */
  show: (fits?: string) => void
  close: () => void
}

/** Whether the name helper is open, and what it opens with. */
export const useNameHelperStore = create<NameHelperState>()((set) => ({
  open: false,
  fits: '',
  show: (fits = '') => set({ open: true, fits }),
  close: () => set({ open: false }),
}))
