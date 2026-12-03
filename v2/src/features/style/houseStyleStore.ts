import { create } from 'zustand'

interface HouseStyleState {
  open: boolean
  show: () => void
  close: () => void
}

/** Whether the house style dialog is open. */
export const useHouseStyleStore = create<HouseStyleState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))
