import { create } from 'zustand'
import type { Id } from '@/domain/types'

interface KindsState {
  open: boolean
  /** The entry it was opened from ("New kind…" in its kind menu): a kind made now is given to it. */
  forEntry: Id | null
  /** Open the codex kinds editor, optionally for an entry that should take the next kind made. */
  show: (forEntry?: Id) => void
  close: () => void
}

/** Whether the codex kinds editor is open. */
export const useKindsStore = create<KindsState>()((set) => ({
  open: false,
  forEntry: null,
  show: (forEntry) => set({ open: true, forEntry: forEntry ?? null }),
  close: () => set({ open: false, forEntry: null }),
}))
