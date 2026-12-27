import { create } from 'zustand'
import type { Id } from '@/domain/types'

/** What the languages window was opened for, from the page. */
export interface LanguageAsk {
  /** A word to look up or add. */
  word?: string
  /** A meaning to find or make a word for. */
  meaning?: string
  /** Put a word in the text in place of the one clicked. False if it couldn't. */
  replace?: (word: string) => boolean
}

interface LanguagesState {
  open: boolean
  /** The language shown, kept for next time. */
  languageId: Id | null
  ask: LanguageAsk | null
  /** Open the window, on a language and for a word if given. */
  show: (languageId?: Id, ask?: LanguageAsk) => void
  close: () => void
}

/** Whether the languages window is open, on which language and what for. */
export const useLanguagesStore = create<LanguagesState>()((set, get) => ({
  open: false,
  languageId: null,
  ask: null,
  show: (languageId, ask) => set({ open: true, languageId: languageId ?? get().languageId, ask: ask ?? null }),
  close: () => set({ open: false, ask: null }),
}))
