/**
 * What research can be attached to: the book's chapters (in order) and codex
 * entries (by name), named the way the shelf shows them.
 */
import { kindInfo, kindNoun } from '@/domain/kinds'
import { chapterLabel } from '@/domain/series'
import type { Id, Project } from '@/domain/types'

/** Something research can be attached to, as a menu shows it. */
export interface ResearchTarget {
  value: Id
  label: string
}

/** A chapter's short name: "Ch 3: The Wake". */
function chapterName(project: Pick<Project, 'chapters' | 'chapterOrder'>, id: Id): string {
  const title = project.chapters[id]?.title.trim()
  return `Ch ${project.chapterOrder.indexOf(id) + 1}${title ? `: ${title}` : ''}`
}

/**
 * An entry's or chapter's name on a chip ("Mira", "Ch 3: The Wake"; in a
 * series, "Book One, Ch 3: The Wake" for another book's), or null when it's gone.
 */
export function targetName(project: Pick<Project, 'id' | 'chapters' | 'chapterOrder' | 'codex' | 'series'>, id: Id): string | null {
  if (project.codex[id]) return project.codex[id].name.trim() || 'Unnamed'
  if (project.chapters[id]) return chapterName(project, id)
  return chapterLabel(project, id)
}

/** Every chapter (in story order), then every entry (by name, with its kind): what research can be attached to. */
export function researchTargets(project: Pick<Project, 'chapters' | 'chapterOrder' | 'codex' | 'kinds'>): ResearchTarget[] {
  return [
    ...project.chapterOrder.filter((id) => project.chapters[id]).map((id) => ({ value: id, label: chapterName(project, id) })),
    ...Object.values(project.codex)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) => ({ value: e.id, label: `${e.name.trim() || 'Unnamed'} (${kindNoun(kindInfo(project, e.kind))})` })),
  ]
}
