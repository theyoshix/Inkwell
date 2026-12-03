import { create } from 'zustand'
import type { Id, Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'

interface RevisionState {
  /** What's open: the passes (set-up and progress), one chapter's checklist, or nothing. */
  open: null | { kind: 'passes' } | { kind: 'chapter'; chapterId: Id }
  showPasses: () => void
  showChapter: (chapterId: Id) => void
  close: () => void
}

/** Which revision dialog is open. */
export const useRevisionStore = create<RevisionState>()((set) => ({
  open: null,
  showPasses: () => set({ open: { kind: 'passes' } }),
  showChapter: (chapterId) => set({ open: { kind: 'chapter', chapterId } }),
  close: () => set({ open: null }),
}))

/**
 * Change revision passes as one project undo step.
 * @param key - Merges repeated small changes (typing a name) into one step.
 */
export const changePasses = (fn: (p: Project) => Project, label: string, key?: string) => useProjectStore.getState().change(fn, { label, key })
