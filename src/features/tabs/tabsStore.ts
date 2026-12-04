import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { closeTabs, keepExisting, NO_TABS, openTab, stepTab, type TabsState } from './tabs'

interface TabsStore extends TabsState {
  /** Close a tab; closing the open chapter's shows the next tab. */
  close: (id: Id) => void
  /** Close every tab but this one, and show it. */
  closeOthers: (id: Id) => void
  /** Close the tabs to the right of this one. */
  closeToRight: (id: Id) => void
  /** Show the next (1) or previous (-1) tab, wrapping round. False with fewer than two tabs. */
  step: (by: 1 | -1) => boolean
}

/** Close some tabs, showing another chapter if the open one went. */
function closing(get: () => TabsStore, set: (s: TabsState) => void, ids: Id[]) {
  const ws = useWorkspaceStore.getState()
  const { tabs, recent, show } = closeTabs(get(), ids, ws.activeChapterId)
  set({ tabs, recent })
  if (show) ws.openChapter(show)
}

/**
 * The chapter tabs over the writing page: every chapter opened this session,
 * until closed (see tabs.ts). Session only, never saved; a different project
 * starts with none. The open chapter always has a tab.
 */
export const useTabsStore = create<TabsStore>()((set, get) => ({
  ...NO_TABS,
  close: (id) => closing(get, set, [id]),
  closeOthers: (id) => {
    useWorkspaceStore.getState().openChapter(id)
    closing(get, set, get().tabs.filter((t) => t !== id))
  },
  closeToRight: (id) => {
    const { tabs } = get()
    closing(get, set, tabs.slice(tabs.indexOf(id) + 1))
  },
  step: (by) => {
    const target = stepTab(get().tabs, useWorkspaceStore.getState().activeChapterId, by)
    if (!target) return false
    useWorkspaceStore.getState().openChapter(target)
    return true
  },
}))

// Opening a chapter gives it a tab (next to the one it was opened from).
useWorkspaceStore.subscribe((state, prev) => {
  const id = state.activeChapterId
  if (!id || id === prev.activeChapterId) return
  const tabs = useTabsStore.getState()
  useTabsStore.setState(openTab(tabs, id, prev.activeChapterId))
})

// A different project starts with no tabs; a deleted chapter loses its tab.
useProjectStore.subscribe((state, prev) => {
  if (state.project.id !== prev.project.id) {
    useTabsStore.setState(NO_TABS)
    return
  }
  const tabs = useTabsStore.getState()
  const kept = keepExisting(tabs, (id) => !!state.project.chapters[id])
  if (kept !== tabs) useTabsStore.setState(kept)
})
