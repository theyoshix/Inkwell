import { create } from 'zustand'

interface WhatChangedState {
  open: boolean
  show: () => void
  close: () => void
}

/** Whether "What changed" is open. */
export const useWhatChangedStore = create<WhatChangedState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))
