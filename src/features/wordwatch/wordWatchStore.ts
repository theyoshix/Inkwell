import { create } from 'zustand'

interface WordWatchState {
  open: boolean
  show: () => void
  close: () => void
}

/** Whether the word watch dialog is open. */
export const useWordWatchStore = create<WordWatchState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))
