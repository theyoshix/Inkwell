import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useProjectStore } from './projectStore'

/** UI-only state: what the writer is looking at. Never saved into the project. */
export type WorkspaceView = 'canvas' | 'outline' | 'timeline' | 'write'

interface WorkspaceState {
  view: WorkspaceView
  activeChapterId: Id | null
  /** Codex entry open in the inspector, if any. */
  inspectedEntryId: Id | null
  /** Canvas card to pan to on the next render (from quick-jump). */
  focusCardId: Id | null
  /** Plain text of the current editor selection, for AI actions. */
  selection: string
  quickJumpOpen: boolean
  newProjectOpen: boolean
  aiPanelOpen: boolean

  openChapter: (id: Id) => void
  showCanvas: () => void
  /** The outline: every chapter as an editable row. */
  showOutline: () => void
  /** The timeline: chapters in story order, with codex lanes. */
  showTimeline: () => void
  inspectEntry: (id: Id | null) => void
  focusCard: (id: Id | null) => void
  setSelection: (text: string) => void
  setQuickJumpOpen: (open: boolean) => void
  setNewProjectOpen: (open: boolean) => void
  toggleAiPanel: () => void
}

/**
 * What the writer is looking at (view, open chapter, inspector, overlays).
 * Resets itself when a different project is opened; see the subscriptions below.
 */
export const useWorkspaceStore = create<WorkspaceState>()((set) => ({
  view: 'canvas',
  activeChapterId: null,
  inspectedEntryId: null,
  focusCardId: null,
  selection: '',
  quickJumpOpen: false,
  newProjectOpen: false,
  aiPanelOpen: true,

  openChapter: (id) => set({ activeChapterId: id, view: 'write', selection: '' }),
  showCanvas: () => set({ view: 'canvas' }),
  showOutline: () => set({ view: 'outline' }),
  showTimeline: () => set({ view: 'timeline' }),
  inspectEntry: (inspectedEntryId) => set({ inspectedEntryId }),
  focusCard: (focusCardId) => set({ focusCardId }),
  setSelection: (selection) => set({ selection }),
  setQuickJumpOpen: (quickJumpOpen) => set({ quickJumpOpen }),
  setNewProjectOpen: (newProjectOpen) => set({ newProjectOpen }),
  toggleAiPanel: () => set((s) => ({ aiPanelOpen: !s.aiPanelOpen })),
}))

// A different project was opened or created: drop references into the old one.
useProjectStore.subscribe((state, prev) => {
  if (state.project.id === prev.project.id) return
  useWorkspaceStore.setState({ view: 'canvas', activeChapterId: null, inspectedEntryId: null, focusCardId: null, selection: '' })
})

// A chapter or entry that's open in the UI was deleted.
useProjectStore.subscribe((state) => {
  const ws = useWorkspaceStore.getState()
  const { chapters, codex } = state.project
  if (ws.activeChapterId && !chapters[ws.activeChapterId]) useWorkspaceStore.setState({ activeChapterId: null, view: 'canvas' })
  if (ws.inspectedEntryId && !codex[ws.inspectedEntryId]) useWorkspaceStore.setState({ inspectedEntryId: null })
})
