/**
 * The chapter the canvas and the entry panels are looking at, for whatever
 * changes over the story. It follows the chapter you're in until another is
 * picked (the canvas's "Links at" slider, or a step in a pair's links);
 * opening a chapter goes back to following.
 */
import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'

/** The chapter picked: null for the start of the book, undefined while it follows the one you're in. */
export const useStoryTimeStore = create<{ picked: Id | null | undefined; pick: (chapterId: Id | null | undefined) => void }>()((set) => ({
  picked: undefined,
  pick: (chapterId) => set({ picked: chapterId !== null && chapterId === useWorkspaceStore.getState().activeChapterId ? undefined : chapterId }),
}))

const follow = () => useStoryTimeStore.setState({ picked: undefined })
useWorkspaceStore.subscribe((s, was) => s.activeChapterId !== was.activeChapterId && follow())
useProjectStore.subscribe((s, was) => s.project.id !== was.project.id && follow())

/** The chapter to show things as of (null: the start of the book). */
export function useStoryTime(): Id | null {
  const picked = useStoryTimeStore((s) => s.picked)
  const active = useWorkspaceStore((s) => s.activeChapterId)
  const inBook = useProjectStore((s) => (picked ? s.project.chapterOrder.includes(picked) : picked === null))
  return inBook ? picked! : active
}
