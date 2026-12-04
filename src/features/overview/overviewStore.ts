import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'

interface OverviewState {
  /** The character whose appearances the bar shows, or null. */
  entryId: Id | null
  setEntry: (id: Id | null) => void
}

/**
 * The overview bar's session state: which character it follows (chosen from
 * the bar's right-click menu). Not saved; cleared when the project changes or
 * the entry is deleted.
 */
export const useOverviewStore = create<OverviewState>()((set) => ({
  entryId: null,
  setEntry: (entryId) => set({ entryId }),
}))

useProjectStore.subscribe((state, prev) => {
  const { entryId } = useOverviewStore.getState()
  if (entryId && (state.project.id !== prev.project.id || !state.project.codex[entryId])) useOverviewStore.setState({ entryId: null })
})
