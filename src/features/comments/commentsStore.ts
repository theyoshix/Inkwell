import { create } from 'zustand'

/** The comment margin's state for the open chapter. Never saved into the project. */
interface CommentsState {
  /** The margin is showing (the writer can hide it to just write). */
  shown: boolean
  /** Resolved comments show too, faded. */
  showResolved: boolean
  /** The comment in focus: the caret's, or the one clicked. */
  activeId: string | null
  /** The comment whose note is being written or changed. */
  editingId: string | null
  /** Open (unresolved) comments in the chapter, for the header's button. */
  openCount: number
  /** Resolved comments in the chapter. */
  resolvedCount: number
  /** No room beside the page: a comment opens under its passage instead, while the caret is in it. */
  narrow: boolean

  set: (patch: Partial<Omit<CommentsState, 'set'>>) => void
}

/** UI state for prose comments (see comments.ts for the comments themselves). */
export const useCommentsStore = create<CommentsState>()((set) => ({
  shown: true,
  showResolved: false,
  activeId: null,
  editingId: null,
  openCount: 0,
  resolvedCount: 0,
  narrow: false,
  set: (patch) => set(patch),
}))
