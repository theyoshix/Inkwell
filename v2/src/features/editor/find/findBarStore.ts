import { create } from 'zustand'

/**
 * The find bar's UI state. It lives outside the editor so the search survives
 * switching chapters: the next chapter's editor picks it up and re-highlights.
 */
interface FindBarState {
  open: boolean
  /** Show the replace row too. */
  replaceMode: boolean
  query: string
  replacement: string
  caseSensitive: boolean
  wholeWord: boolean
  /** Bumped on every open request so the bar can re-focus its input. */
  focusRequest: number
  /** A match to select once that chapter's editor has the search (set by project search). */
  pendingJump: { chapterId: string; index: number } | null

  /** Open the bar (Ctrl+F, or Ctrl+H with `replace`), seeding the query from a selection. */
  openBar: (opts?: { replace?: boolean; seed?: string }) => void
  close: () => void
  /**
   * Open the bar with this search and select match number `index` in the given
   * chapter once its editor is showing. Used by project-wide search.
   */
  showMatch: (opts: { query: string; caseSensitive: boolean; wholeWord: boolean; chapterId: string; index: number }) => void
  /** Called by the find bar once it has handled `pendingJump`. */
  clearJump: () => void
  set: (patch: Partial<Pick<FindBarState, 'query' | 'replacement' | 'caseSensitive' | 'wholeWord' | 'replaceMode'>>) => void
}

/** Find bar state: open/closed, query, replacement and options. */
export const useFindBarStore = create<FindBarState>()((set) => ({
  open: false,
  replaceMode: false,
  query: '',
  replacement: '',
  caseSensitive: false,
  wholeWord: false,
  focusRequest: 0,
  pendingJump: null,

  openBar: ({ replace = false, seed } = {}) =>
    set((s) => ({
      open: true,
      replaceMode: replace || s.replaceMode,
      // Single-line selections make a good starting query; paragraphs don't.
      query: seed && !seed.includes('\n') && seed.length <= 100 ? seed : s.query,
      focusRequest: s.focusRequest + 1,
    })),
  close: () => set({ open: false }),
  showMatch: ({ query, caseSensitive, wholeWord, chapterId, index }) =>
    set({ open: true, query, caseSensitive, wholeWord, pendingJump: { chapterId, index } }),
  clearJump: () => set({ pendingJump: null }),
  set: (patch) => set(patch),
}))
