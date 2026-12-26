import { create } from 'zustand'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useResearchStore } from '@/features/research/researchStore'
import { useSearchStore } from '@/features/search/searchStore'

/** The cuttings drawer's UI state. Never saved into the project. */
interface CuttingsState {
  /** The drawer is showing in the left panel, in place of the chapters. */
  open: boolean
  /** Words to look for in the cuttings. */
  query: string
  /** Show the drawer (opening the left panel if it was collapsed). */
  openPanel: () => void
  close: () => void
  setQuery: (query: string) => void
}

/** Cuttings drawer state: open or closed, and what's being looked for. */
export const useCuttingsStore = create<CuttingsState>()((set) => ({
  open: false,
  query: '',
  openPanel: () => {
    useWorkspaceStore.getState().setSidePanelOpen(true)
    useSearchStore.getState().close()
    useResearchStore.getState().close()
    set({ open: true })
  },
  close: () => set({ open: false }),
  setQuery: (query) => set({ query }),
}))

// The left panel shows one thing at a time: opening Find or the research shelf closes this.
const giveWay = (s: { open: boolean }, before: { open: boolean }) => {
  if (s.open && !before.open) useCuttingsStore.getState().close()
}
useSearchStore.subscribe(giveWay)
useResearchStore.subscribe(giveWay)
