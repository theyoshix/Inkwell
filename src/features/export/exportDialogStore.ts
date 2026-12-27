import { create } from 'zustand'

interface ExportDialogState {
  /** The Export dialog is showing. Opened from the app menu (Ctrl+Shift+E). */
  open: boolean
  setOpen: (open: boolean) => void
}

/** Whether the Export dialog is open. */
export const useExportDialogStore = create<ExportDialogState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))
