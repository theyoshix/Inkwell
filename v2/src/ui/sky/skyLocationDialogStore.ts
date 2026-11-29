import { create } from 'zustand'

/** Whether the Sky location dialog is open (from the app menu; later the Settings dialog). */
export const useSkyLocationDialogStore = create<{ open: boolean; setOpen: (open: boolean) => void }>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
