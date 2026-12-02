/**
 * Plot threads: storylines (a mystery, a romance, a feud) tagged on chapters
 * or single scenes and followed through the book. The pure parts: changing
 * threads and tags, and reading where each thread runs.
 */
import type { Chapter, Id, PlotThread, Project, RegionColor } from '@/domain/types'
import { newId } from '@/domain/types'
import { chapterScenes } from '@/features/scenes/scenes'

/** Colors handed to new threads in turn (the region tints, less plain). */
export const THREAD_COLORS: readonly RegionColor[] = ['rose', 'blue', 'amber', 'green', 'violet']

/** The project's threads, in the order they were made. */
export function threadList(project: Pick<Project, 'threads'>): PlotThread[] {
  return Object.values(project.threads ?? {})
}

/** Add a thread; its color is the least used so far. */
export function addThread(project: Project, name: string): { project: Project; id: Id } {
  const id = newId('th')
  const used = threadList(project).map((t) => t.color)
  const color = [...THREAD_COLORS].sort((a, b) => used.filter((c) => c === a).length - used.filter((c) => c === b).length)[0]
  return { id, project: { ...project, threads: { ...project.threads, [id]: { id, name: name.trim(), color } } } }
}

/** Rename or recolor a thread. */
export function editThread(project: Project, id: Id, patch: Partial<Omit<PlotThread, 'id'>>): Project {
  const thread = project.threads?.[id]
  if (!thread) return project
  return { ...project, threads: { ...project.threads, [id]: { ...thread, ...patch } } }
}

/** A chapter with a thread taken off it and its scenes. */
function untag(chapter: Chapter, id: Id): Chapter {
  const threads = chapter.threads?.filter((t) => t !== id)
  const sceneThreads = chapter.sceneThreads && Object.fromEntries(Object.entries(chapter.sceneThreads).map(([k, ids]) => [k, ids.filter((t) => t !== id)]).filter(([, ids]) => ids.length))
  return { ...chapter, threads: threads?.length ? threads : undefined, sceneThreads: sceneThreads && Object.keys(sceneThreads).length ? sceneThreads : undefined }
}

/** Delete a thread, and its tags everywhere. */
export function deleteThread(project: Project, id: Id): Project {
  if (!project.threads?.[id]) return project
  const { [id]: _gone, ...threads } = project.threads
  const chapters = Object.fromEntries(Object.entries(project.chapters).map(([cid, c]) => [cid, untag(c, id)]))
  return { ...project, threads, chapters }
}

/** The threads a chapter (or one scene of it, by key) carries. */
export function threadsOf(chapter: Pick<Chapter, 'threads' | 'sceneThreads'>, sceneKey?: string): Id[] {
  return sceneKey === undefined ? (chapter.threads ?? []) : (chapter.sceneThreads?.[sceneKey] ?? [])
}

/** Tag or untag a chapter (or one of its scenes) with a thread. */
export function toggleThread(project: Project, chapterId: Id, threadId: Id, sceneKey?: string): Project {
  const chapter = project.chapters[chapterId]
  if (!chapter || !project.threads?.[threadId]) return project
  const now = threadsOf(chapter, sceneKey)
  const next = now.includes(threadId) ? now.filter((t) => t !== threadId) : [...now, threadId]
  const patch: Partial<Chapter> =
    sceneKey === undefined
      ? { threads: next.length ? next : undefined }
      : (() => {
          const { [sceneKey]: _old, ...rest } = chapter.sceneThreads ?? {}
          const all = next.length ? { ...rest, [sceneKey]: next } : rest
          return { sceneThreads: Object.keys(all).length ? all : undefined }
        })()
  return { ...project, chapters: { ...project.chapters, [chapterId]: { ...chapter, ...patch } } }
}

/** Where a thread runs in one chapter: the whole chapter, or some of its scenes (numbers from 1). */
export interface ThreadPresence {
  whole: boolean
  scenes: number[]
  /** Scenes in the chapter. */
  of: number
}

/** Where a thread runs, by chapter id; chapters it's absent from are left out. */
export function threadPresence(project: Project, threadId: Id): Record<Id, ThreadPresence> {
  const out: Record<Id, ThreadPresence> = {}
  for (const id of project.chapterOrder) {
    const chapter = project.chapters[id]
    if (!chapter) continue
    const whole = !!chapter.threads?.includes(threadId)
    const sceneTags = chapter.sceneThreads ?? {}
    const tagged = Object.keys(sceneTags).some((k) => sceneTags[k].includes(threadId))
    if (!whole && !tagged) continue
    const scenes = chapterScenes(chapter)
    out[id] = { whole, scenes: tagged ? scenes.filter((s) => sceneTags[s.key]?.includes(threadId)).map((s) => s.number) : [], of: scenes.length }
  }
  return out
}

/** Whether a chapter carries a thread at all (whole, or in a scene). */
export function chapterHasThread(chapter: Pick<Chapter, 'threads' | 'sceneThreads'>, threadId: Id): boolean {
  return !!chapter.threads?.includes(threadId) || Object.values(chapter.sceneThreads ?? {}).some((ids) => ids.includes(threadId))
}

/** A thread gone quiet: where it last ran. */
export interface QuietThread {
  thread: PlotThread
  /** Index in the manuscript of the last chapter it ran in. */
  last: number
}

/** Chapters a thread has to be missing for before it's worth a word. */
export const QUIET_FOR = 3

/**
 * Threads that ran before this chapter but not for `QUIET_FOR` chapters or
 * more, and don't come back here or later: longest quiet first.
 */
export function quietThreads(project: Project, chapterId: Id): QuietThread[] {
  const here = project.chapterOrder.indexOf(chapterId)
  if (here < 0) return []
  const out: QuietThread[] = []
  for (const thread of threadList(project)) {
    const seen = project.chapterOrder.flatMap((id, i) => (project.chapters[id] && chapterHasThread(project.chapters[id], thread.id) ? [i] : []))
    if (!seen.length || seen.some((i) => i >= here)) continue
    const last = Math.max(...seen)
    if (here - last >= QUIET_FOR) out.push({ thread, last })
  }
  return out.sort((a, b) => a.last - b.last)
}
