import { create } from 'zustand'

interface CalendarState {
  open: boolean
  show: () => void
  close: () => void
}

/** Whether the calendar window (Story → Calendar) is open. */
export const useCalendarStore = create<CalendarState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  close: () => set({ open: false }),
}))
