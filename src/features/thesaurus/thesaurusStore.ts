import { create } from 'zustand'
import type { WordPlace } from './askWord'

/** The word on the page the thesaurus was opened for. */
export interface ThesaurusTarget extends WordPlace {
  /** Put another word in its place. @returns false if it isn't there any more. */
  replace: (text: string) => boolean
}

interface ThesaurusState {
  open: boolean
  /** The word on the page, or null when it was opened just to look something up. */
  target: ThesaurusTarget | null
  show: (target?: ThesaurusTarget | null) => void
  close: () => void
}

/** Whether the thesaurus is open, and for which word on the page. */
export const useThesaurusStore = create<ThesaurusState>()((set) => ({
  open: false,
  target: null,
  show: (target = null) => set({ open: true, target }),
  close: () => set({ open: false, target: null }),
}))
