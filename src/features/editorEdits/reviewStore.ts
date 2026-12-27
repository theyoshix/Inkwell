import { create } from 'zustand'
import type { Id } from '@/domain/types'
import type { ReturnedFile } from '@/features/betaReaders/readReturned'

/** A returned copy that's been read, waiting for the writer to start on it. */
export interface PendingReview {
  fileName: string
  file: ReturnedFile
}

interface ReviewState {
  /** The Your editor window is showing. */
  open: boolean
  pending: PendingReview | null
  /** The change being looked at in the open chapter; `first` for the chapter's first, once it opens. */
  activeId: Id | 'first' | null
  /** The last decision, while it can be taken back from the bar. */
  last: { ids: Id[]; accepted: boolean } | null
  show: () => void
  close: () => void
}

/** What's on screen of an editor's changes. The changes themselves are the project's (`editorEdits`). */
export const useReviewStore = create<ReviewState>()((set) => ({
  open: false,
  pending: null,
  activeId: null,
  last: null,
  show: () => set({ open: true }),
  close: () => set({ open: false, pending: null }),
}))
