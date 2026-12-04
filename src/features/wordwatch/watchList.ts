/**
 * Changing the book's watch list. Entries are tidied (see `cleanEntry`), kept
 * in the order added, and never repeated; an empty list is removed.
 */
import type { Project } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { cleanEntry } from './wordWatch'

/** The project with these entries added to its watch list (blank and repeated ones skipped). */
export function addWatchWords(project: Project, entries: readonly string[]): Project {
  const list = [...(project.watchWords ?? [])]
  for (const e of entries.map(cleanEntry)) if (e && !list.includes(e)) list.push(e)
  return list.length === (project.watchWords?.length ?? 0) ? project : { ...project, watchWords: list }
}

/** The project with one entry taken off its watch list. */
export function removeWatchWord(project: Project, entry: string): Project {
  const list = (project.watchWords ?? []).filter((w) => w !== entry)
  if (list.length === (project.watchWords?.length ?? 0)) return project
  const { watchWords: _old, ...rest } = project
  return list.length ? { ...rest, watchWords: list } : rest
}

/** Change the watch list as one undo step. */
export const changeWatchList = (fn: (p: Project) => Project, label: string) => useProjectStore.getState().change(fn, { label })
