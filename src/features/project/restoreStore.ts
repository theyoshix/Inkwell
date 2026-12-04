import { create } from 'zustand'

interface RestoreState {
  open: boolean
  setOpen: (open: boolean) => void
}

/** Whether the restore dialog is open (File → Restore a backup…). */
export const useRestoreStore = create<RestoreState>()((set) => ({ open: false, setOpen: (open) => set({ open }) }))
