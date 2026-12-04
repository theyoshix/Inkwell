import { create } from 'zustand'
import type { ResearchFilter } from '@/domain/research'
import type { ResearchItem } from '@/domain/types'
import { useWorkspaceStore } from '@/features/project/workspaceStore'

/** The research shelf's UI state. Never saved into the project. */
interface ResearchState {
  /** The shelf is showing in the left panel, in place of the chapters. */
  open: boolean
  /** Which items it shows. */
  filter: ResearchFilter
  /** Words to look for in the items. */
  query: string
  /** A new item being written (a quote or link not yet on the shelf), if any. */
  adding: ResearchItem['kind'] | null

  /** Show the shelf (opening the left panel if it was collapsed), optionally with a filter. */
  openPanel: (filter?: ResearchFilter) => void
  close: () => void
  setFilter: (filter: ResearchFilter) => void
  setQuery: (query: string) => void
  setAdding: (adding: ResearchItem['kind'] | null) => void
}

/** Research shelf state: open or closed, what it shows, what's being added. */
export const useResearchStore = create<ResearchState>()((set) => ({
  open: false,
  filter: { type: 'all' },
  query: '',
  adding: null,

  openPanel: (filter) => {
    useWorkspaceStore.getState().setSidePanelOpen(true)
    set((s) => ({ open: true, filter: filter ?? s.filter }))
  },
  close: () => set({ open: false, adding: null }),
  setFilter: (filter) => set({ filter }),
  setQuery: (query) => set({ query }),
  setAdding: (adding) => set({ adding }),
}))
