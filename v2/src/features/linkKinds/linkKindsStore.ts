import { create } from 'zustand'
import type { Id } from '@/domain/types'

interface LinkKindsState {
  open: boolean
  /** The link it was opened from ("New kind…" in its menu): a kind made now is given to it. */
  forLink: Id | null
  /** Open the link kinds editor, optionally for a link that should take the next kind made. */
  show: (forLink?: Id) => void
  close: () => void
}

/** Whether the link kinds editor is open. */
export const useLinkKindsStore = create<LinkKindsState>()((set) => ({
  open: false,
  forLink: null,
  show: (forLink) => set({ open: true, forLink: forLink ?? null }),
  close: () => set({ open: false, forLink: null }),
}))
