import { create } from 'zustand'
import type { CodexKind, Id } from '@/domain/types'
import type { CanvasView } from '@/ui/sky/canvasView'
import { useProjectStore } from './projectStore'

/** UI-only state: what the writer is looking at. Never saved into the project. */
export type WorkspaceView = 'canvas' | 'ideas' | 'outline' | 'timeline' | 'grid' | 'write' | 'layout' | 'read'

interface WorkspaceState {
  view: WorkspaceView
  activeChapterId: Id | null
  /** Codex entry open in the inspector, if any. */
  inspectedEntryId: Id | null
  /** Canvas card to pan to on the next render (from Find). */
  focusCardId: Id | null
  /** Where the canvas should look next (going back to a canvas spot); the canvas applies it and clears it. */
  viewportRequest: CanvasView | null
  /** Plain text of the current editor selection, for AI actions. */
  selection: string
  newProjectOpen: boolean
  aiPanelOpen: boolean
  /** The left panel (chapters or Find) is showing; the rail can collapse it for more room. */
  sidePanelOpen: boolean
  /** A new codex entry asked for from outside the canvas (Story menu); the canvas adds it and clears this. */
  addRequest: CodexKind | null

  openChapter: (id: Id) => void
  /** The writing view, on the chapter last open (or the first one). Does nothing without chapters. */
  showWrite: () => void
  showCanvas: () => void
  /** The outline: every chapter as an editable row. */
  showOutline: () => void
  /** The timeline: chapters in story order, with codex lanes. */
  showTimeline: () => void
  /** The plot grid: chapters down, plot threads across, a planning note in each cell. */
  showGrid: () => void
  /** The ideas board: brainstorming apart from the story map. */
  showIdeas: () => void
  /** Layout: the finished book's pages, where pictures and new pages are placed. */
  showLayout: () => void
  /** Reading mode: the whole manuscript as one read-only page, with comments. */
  showReading: () => void
  inspectEntry: (id: Id | null) => void
  focusCard: (id: Id | null) => void
  /** Ask the canvas to look somewhere (null clears the request). */
  requestViewport: (view: CanvasView | null) => void
  setSelection: (text: string) => void
  setNewProjectOpen: (open: boolean) => void
  toggleAiPanel: () => void
  setSidePanelOpen: (open: boolean) => void
  /** Show the canvas and add a new entry of `kind` there (null clears the request). */
  requestAdd: (kind: CodexKind | null) => void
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
  viewportRequest: null,
  selection: '',
  newProjectOpen: false,
  aiPanelOpen: true,
  sidePanelOpen: true,
  addRequest: null,

  openChapter: (id) => set({ activeChapterId: id, view: 'write', selection: '' }),
  showWrite: () =>
    set((s) => {
      const { chapters, chapterOrder } = useProjectStore.getState().project
      const id = s.activeChapterId && chapters[s.activeChapterId] ? s.activeChapterId : chapterOrder[0]
      return id ? { activeChapterId: id, view: 'write' } : {}
    }),
  showCanvas: () => set({ view: 'canvas' }),
  showOutline: () => set({ view: 'outline' }),
  showTimeline: () => set({ view: 'timeline' }),
  showGrid: () => set({ view: 'grid' }),
  showIdeas: () => set({ view: 'ideas' }),
  showLayout: () => set({ view: 'layout' }),
  showReading: () => set({ view: 'read' }),
  inspectEntry: (inspectedEntryId) => set({ inspectedEntryId }),
  focusCard: (focusCardId) => set({ focusCardId }),
  requestViewport: (viewportRequest) => set({ viewportRequest }),
  setSelection: (selection) => set({ selection }),
  setNewProjectOpen: (newProjectOpen) => set({ newProjectOpen }),
  toggleAiPanel: () => set((s) => ({ aiPanelOpen: !s.aiPanelOpen })),
  setSidePanelOpen: (sidePanelOpen) => set({ sidePanelOpen }),
  requestAdd: (addRequest) => set(addRequest ? { addRequest, view: 'canvas' } : { addRequest }),
}))

// A different project was opened or created: drop references into the old one.
useProjectStore.subscribe((state, prev) => {
  if (state.project.id === prev.project.id) return
  useWorkspaceStore.setState({ view: 'canvas', activeChapterId: null, inspectedEntryId: null, focusCardId: null, viewportRequest: null, selection: '' })
})

// A chapter or entry that's open in the UI was deleted.
useProjectStore.subscribe((state) => {
  const ws = useWorkspaceStore.getState()
  const { chapters, codex } = state.project
  if (ws.activeChapterId && !chapters[ws.activeChapterId]) useWorkspaceStore.setState({ activeChapterId: null, view: 'canvas' })
  if (ws.inspectedEntryId && !codex[ws.inspectedEntryId]) useWorkspaceStore.setState({ inspectedEntryId: null })
})
