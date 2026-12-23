/** What an entry can be linked to, as the link field is typed in: other entries, chapters, or someone not in the codex yet. Pure. */
import { entryLabel } from '@/domain/kinds'
import type { CodexEntry, Id, Project } from '@/domain/types'
import { foldName, pickByName } from '@/lib/text/pickNames'

/** An entry or a chapter to link to. */
export interface LinkTarget {
  id: Id
  /** The entry's name, or the chapter's title. */
  label: string
  /** The entry; absent for a chapter. */
  entry?: CodexEntry
  /** The chapter's position in the book (0-based); absent for an entry. */
  index?: number
  /** Linked with it already: shown, so it isn't looked for in vain, but not to pick. */
  linked: boolean
}

/** Everything that fits what's typed. */
export interface LinkTargets {
  entries: LinkTarget[]
  chapters: LinkTarget[]
  /** The name typed, when nobody in the codex goes by it: a new entry's. */
  fresh: string | null
}

/**
 * What to offer for a link from an entry. Entries are found by any of their
 * names, chapters by title or number. With nothing typed yet it's everything
 * that isn't linked already.
 */
export function linkTargets(project: Project, entryId: Id, query: string): LinkTargets {
  const typed = query.trim().replace(/\s+/g, ' ')
  const already = new Set(project.relationships.flatMap((r) => (r.from === entryId ? [r.to] : r.to === entryId ? [r.from] : [])))
  const offer = (targets: LinkTarget[]) => (typed ? targets : targets.filter((t) => !t.linked))
  const codex = Object.values(project.codex)
  const entries = codex
    .filter((e) => e.id !== entryId)
    .map((entry): LinkTarget => ({ id: entry.id, label: entryLabel(project, entry), entry, linked: already.has(entry.id) }))
    .sort((a, b) => a.label.localeCompare(b.label))
  const chapters = project.chapterOrder.flatMap((id, index): LinkTarget[] => {
    const chapter = project.chapters[id]
    return chapter ? [{ id, label: chapter.title.trim() || 'Untitled', index, linked: already.has(id) }] : []
  })
  const known = codex.some((e) => [e.name, ...e.aliases].some((n) => foldName(n) === foldName(typed)))
  return {
    entries: offer(pickByName(typed, entries, (t) => [t.label, ...(t.entry?.aliases ?? [])])),
    chapters: offer(pickByName(typed, chapters, (t) => [t.label, `${t.index! + 1}`, `Ch ${t.index! + 1}`, `Chapter ${t.index! + 1}`])),
    fresh: typed && !known ? typed : null,
  }
}
