import { useShallow } from 'zustand/react/shallow'
import type { Chapter, Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'

/** Ids before and after `id` in manuscript order (undefined at either end, or if `id` isn't found). */
export function adjacentChapterIds(order: Id[], id: Id | null): { prev?: Id; next?: Id } {
  const i = id ? order.indexOf(id) : -1
  if (i === -1) return {}
  return { prev: order[i - 1], next: order[i + 1] }
}

/** React hook: the previous and next chapters around `id`, for the WriteView footer. */
export function useAdjacentChapters(id: Id | null): { prev?: Chapter; next?: Chapter } {
  return useProjectStore(
    useShallow((s) => {
      const { prev, next } = adjacentChapterIds(s.project.chapterOrder, id)
      return {
        prev: prev ? s.project.chapters[prev] : undefined,
        next: next ? s.project.chapters[next] : undefined,
      }
    }),
  )
}
