import { create } from 'zustand'
import type { Id } from '@/domain/types'

interface ReadingState {
  /** Where the page was scrolled to, so coming back to reading picks up there. */
  scrollTop: number
  /** The chapter with a passage selected, and the passage: the selection bar follows it. */
  selected: { chapterId: Id; from: number; to: number } | null
  set: (patch: Partial<Omit<ReadingState, 'set'>>) => void
}

/** Reading mode's state for this session. Never saved into the project. */
export const useReadingStore = create<ReadingState>()((set) => ({
  scrollTop: 0,
  selected: null,
  set: (patch) => set(patch),
}))
