import { create } from 'zustand'

interface SeriesState {
  open: boolean
  show: () => void
  close: () => void
}

/** Whether the Series dialog (make a series, or its books) is open. */
export const useSeriesStore = create<SeriesState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))
