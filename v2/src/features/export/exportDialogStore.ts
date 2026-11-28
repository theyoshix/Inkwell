import { create } from 'zustand'
import type { CoverImage } from './options'

interface ExportDialogState {
  /** The Export dialog is showing. Opened from the app menu (Ctrl+Shift+E). */
  open: boolean
  /** EPUB cover picked this session. Not saved: pick it again after a restart. */
  cover: CoverImage | null
  setOpen: (open: boolean) => void
  setCover: (cover: CoverImage | null) => void
}

/** Export dialog state: open/closed and the session's EPUB cover. */
export const useExportDialogStore = create<ExportDialogState>()((set) => ({
  open: false,
  cover: null,
  setOpen: (open) => set({ open }),
  setCover: (cover) => set({ cover }),
}))
