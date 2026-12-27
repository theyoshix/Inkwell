import { create } from 'zustand'
import type { CodexKind } from '@/domain/types'
import { useCuttingsStore } from '@/features/cuttings/cuttingsStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useResearchStore } from '@/features/research/researchStore'
import { useSearchStore } from '@/features/search/searchStore'

/** The codex panel's UI state. Never saved into the project. */
interface CodexPanelState {
  /** The codex is showing in the left panel, in place of the chapters. */
  open: boolean
  /** Words to look for in the entries. */
  query: string
  /** Kinds folded down to their heading. */
  folded: ReadonlySet<CodexKind>
  /** Show the codex (opening the left panel if it was collapsed). */
  openPanel: () => void
  close: () => void
  setQuery: (query: string) => void
  /** Fold a kind, or open it again. */
  toggle: (kind: CodexKind) => void
}

/** Codex panel state: open or closed, what's looked for, and which kinds are folded. */
export const useCodexPanelStore = create<CodexPanelState>()((set) => ({
  open: false,
  query: '',
  folded: new Set(),
  openPanel: () => {
    useWorkspaceStore.getState().setSidePanelOpen(true)
    useSearchStore.getState().close()
    useResearchStore.getState().close()
    useCuttingsStore.getState().close()
    set({ open: true })
  },
  close: () => set({ open: false }),
  setQuery: (query) => set({ query }),
  toggle: (kind) =>
    set((s) => {
      const folded = new Set(s.folded)
      if (!folded.delete(kind)) folded.add(kind)
      return { folded }
    }),
}))

// The left panel shows one thing at a time: opening Find, the research shelf or the cuttings closes this.
const giveWay = (s: { open: boolean }, before: { open: boolean }) => {
  if (s.open && !before.open) useCodexPanelStore.getState().close()
}
useSearchStore.subscribe(giveWay)
useResearchStore.subscribe(giveWay)
useCuttingsStore.subscribe(giveWay)
