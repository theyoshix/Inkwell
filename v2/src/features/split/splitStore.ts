import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { besideChapter, type SplitSide } from './split'

/** The pane's share of the width: within these, dragged by the divider. */
export const SPLIT_MIN = 0.25
/** The pane's widest share. */
export const SPLIT_MAX = 0.6

interface SplitState {
  /** What shows beside the page, or null when the view isn't split. */
  side: SplitSide | null
  /** The pane's share of the width. */
  width: number
  /** Show something beside the page. */
  open: (side: SplitSide) => void
  /** Another chapter beside the page (the next one at first, or the one shown last). */
  openChapter: (id?: Id) => void
  /** The open chapter's notes beside the page. */
  openNotes: () => void
  close: () => void
  /** Split (as last time, or with the next chapter) or close the split. */
  toggle: () => void
  setWidth: (width: number) => void
}

// What the pane showed last, so toggling brings it back.
let lastSide: SplitSide | null = null

/**
 * Split view: what the pane beside the page shows. Kept for the session
 * (not saved): a split is a way of working, not part of the book.
 */
export const useSplitStore = create<SplitState>()((set, get) => ({
  side: null,
  width: 0.42,
  open: (side) => {
    lastSide = side
    set({ side })
  },
  openChapter: (id) => {
    const { chapterOrder } = useProjectStore.getState().project
    const active = useWorkspaceStore.getState().activeChapterId
    const last = lastSide?.kind === 'chapter' && lastSide.chapterId !== active && chapterOrder.includes(lastSide.chapterId) ? lastSide.chapterId : null
    const chapterId = id ?? last ?? besideChapter(chapterOrder, active)
    if (chapterId) get().open({ kind: 'chapter', chapterId })
  },
  openNotes: () => get().open({ kind: 'notes' }),
  close: () => set({ side: null }),
  toggle: () => {
    if (get().side) get().close()
    else if (lastSide?.kind === 'notes') get().openNotes()
    else get().openChapter()
  },
  setWidth: (width) => set({ width: Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, width)) }),
}))

// Opening the chapter shown beside the page swaps the two: the one written in until now goes beside.
useWorkspaceStore.subscribe((s, prev) => {
  const side = useSplitStore.getState().side
  if (s.activeChapterId === prev.activeChapterId || side?.kind !== 'chapter' || side.chapterId !== s.activeChapterId) return
  if (prev.activeChapterId) useSplitStore.getState().open({ kind: 'chapter', chapterId: prev.activeChapterId })
  else useSplitStore.getState().close()
})

// A different project, or the chapter beside the page deleted: nothing to show there.
useProjectStore.subscribe((s, prev) => {
  if (s.project.id !== prev.project.id) {
    lastSide = null
    useSplitStore.getState().close()
    return
  }
  const side = useSplitStore.getState().side
  if (side?.kind === 'chapter' && !s.project.chapters[side.chapterId]) useSplitStore.getState().close()
})
