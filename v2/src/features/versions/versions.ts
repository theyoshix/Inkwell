/**
 * Version tags: the whole book kept under a name ("First draft complete"),
 * to compare with or go back to. Unlike backups (features/project/backups.ts)
 * they're taken only when the writer asks, and kept until the writer deletes
 * them. Pure rules here; the repository reads and writes the files
 * (`versions/<id>.json` in the project's folder).
 */
import { newId, type Id, type Project } from '@/domain/types'
import { toBackup } from '@/features/project/backups'
import { compareDocs, type Comparison } from '@/features/snapshots/compare'

/** A tagged version: its name, when it was taken, and the book as it was (pictures aside, as in a backup). */
export interface VersionTag {
  id: Id
  name: string
  /** ISO time. */
  takenAt: string
  project: Project
}

/** A new version of the book as it is now. */
export function newVersion(name: string, project: Project, now = new Date()): VersionTag {
  return { id: newId('ver'), name: name.trim(), takenAt: now.toISOString(), project: toBackup(project) }
}

/** Why a name can't be used for a version, or null. Names are new among the book's versions (any case). */
export function versionNameProblem(name: string, versions: Pick<VersionTag, 'id' | 'name'>[], own?: Id): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Give the version a name.'
  if (versions.some((v) => v.id !== own && v.name.trim().toLowerCase() === trimmed.toLowerCase())) return `There’s already a version called “${trimmed}”.`
  return null
}

/** Newest first. */
export const byNewest = (a: VersionTag, b: VersionTag) => b.takenAt.localeCompare(a.takenAt)

/** Words in a project's chapters. */
export const wordsIn = (p: Pick<Project, 'chapters' | 'chapterOrder'>) => p.chapterOrder.reduce((n, id) => n + (p.chapters[id]?.wordCount ?? 0), 0)

/** A chapter in a comparison: where it is now (or was), and its title. */
export interface ChapterRef {
  id: Id
  /** Its number in the book it's in (1-based). */
  number: number
  title: string
}

/** A chapter changed since the version: what was cut and added, and its title then if it was renamed. */
export interface ChangedChapter extends ChapterRef {
  comparison: Comparison
  /** Its title in the version, when it differs. */
  titleThen?: string
}

/** How the book now differs from a version, chapter by chapter. */
export interface VersionChanges {
  /** Chapters written since (in the book's order). */
  added: ChapterRef[]
  /** Chapters the version has that the book doesn't now (in the version's order). */
  removed: ChapterRef[]
  /** Chapters in both whose text or title differs (in the book's order). */
  changed: ChangedChapter[]
  /** Chapters in both, in a different order. */
  reordered: boolean
  wordsThen: number
  wordsNow: number
  /** Nothing differs. */
  same: boolean
}

/** How `now` differs from the version `then` of the same book. */
export function compareVersion(then: Pick<Project, 'chapters' | 'chapterOrder'>, now: Pick<Project, 'chapters' | 'chapterOrder'>): VersionChanges {
  const thenIds = then.chapterOrder.filter((id) => then.chapters[id])
  const nowIds = now.chapterOrder.filter((id) => now.chapters[id])
  const before = new Set(thenIds)
  const after = new Set(nowIds)
  const ref = (p: typeof now, ids: Id[]) => (id: Id): ChapterRef => ({ id, number: ids.indexOf(id) + 1, title: p.chapters[id].title })

  const added = nowIds.filter((id) => !before.has(id)).map(ref(now, nowIds))
  const removed = thenIds.filter((id) => !after.has(id)).map(ref(then, thenIds))
  const changed: ChangedChapter[] = []
  for (const id of nowIds) {
    if (!before.has(id)) continue
    const was = then.chapters[id]
    const is = now.chapters[id]
    const comparison = compareDocs(was.content, is.content)
    const renamed = was.title.trim() !== is.title.trim()
    if (comparison.identical && !renamed) continue
    changed.push({ ...ref(now, nowIds)(id), comparison, ...(renamed && { titleThen: was.title }) })
  }
  const kept = (ids: Id[], other: Set<Id>) => ids.filter((id) => other.has(id))
  const reordered = kept(thenIds, after).join() !== kept(nowIds, before).join()
  return {
    added,
    removed,
    changed,
    reordered,
    wordsThen: wordsIn(then),
    wordsNow: wordsIn(now),
    same: !added.length && !removed.length && !changed.length && !reordered,
  }
}
