import { create } from 'zustand'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useResearchStore } from '@/features/research/researchStore'

/** The project search panel's UI state. Never saved into the project. */
interface SearchState {
  /** Find is showing in the left panel, in place of the chapters. */
  open: boolean
  /** Show the replace row too. */
  replaceMode: boolean
  query: string
  replacement: string
  caseSensitive: boolean
  wholeWord: boolean
  /** Bumped on every open request so the panel can re-focus its input. */
  focusRequest: number

  /** Show Find (Ctrl+K, Ctrl+Shift+F), seeding the query from a one-line selection. Opens the left panel if it was collapsed. */
  openPanel: (opts?: { seed?: string; replace?: boolean }) => void
  close: () => void
  set: (patch: Partial<Pick<SearchState, 'query' | 'replacement' | 'caseSensitive' | 'wholeWord' | 'replaceMode'>>) => void
}

/** Project search state: open/closed, query, replacement and options. */
export const useSearchStore = create<SearchState>()((set) => ({
  open: false,
  replaceMode: false,
  query: '',
  replacement: '',
  caseSensitive: false,
  wholeWord: false,
  focusRequest: 0,

  openPanel: ({ seed, replace = false } = {}) => {
    useWorkspaceStore.getState().setSidePanelOpen(true)
    useResearchStore.getState().close()
    set((s) => ({
      open: true,
      replaceMode: replace || s.replaceMode,
      query: seed && !seed.includes('\n') && seed.length <= 100 ? seed : s.query,
      focusRequest: s.focusRequest + 1,
    }))
  },
  close: () => set({ open: false }),
  set: (patch) => set(patch),
}))

// The left panel shows one thing at a time: opening the research shelf closes Find.
useResearchStore.subscribe((s, before) => {
  if (s.open && !before.open) useSearchStore.getState().close()
})
