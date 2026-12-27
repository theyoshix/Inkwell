import { create } from 'zustand'

interface BookDetailsState {
  /** The Book details window is showing. */
  open: boolean
  show: () => void
  close: () => void
}

/** Whether the Book details window is open (File → Book details…, or from Export). */
export const useBookDetailsStore = create<BookDetailsState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))
