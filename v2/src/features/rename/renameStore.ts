import { create } from 'zustand'
import type { Id } from '@/domain/types'

interface RenameState {
  /** The entry being renamed everywhere, or null when the dialog is closed. */
  entryId: Id | null
  /** Open "Rename everywhere" for an entry. */
  show: (entryId: Id) => void
  close: () => void
}

/** Whether "Rename everywhere" is open, and for which entry. */
export const useRenameStore = create<RenameState>()((set) => ({
  entryId: null,
  show: (entryId) => set({ entryId }),
  close: () => set({ entryId: null }),
}))
