import { create } from 'zustand'

/** Whether the Fonts dialog is open. Opened from the app menu (later: the Settings dialog). */
export const useFontsDialogStore = create<{ open: boolean; setOpen: (open: boolean) => void }>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
