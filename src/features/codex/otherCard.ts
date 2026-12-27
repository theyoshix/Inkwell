import { entryLabel } from '@/domain/kinds'
import type { CodexEntry, Id, Project } from '@/domain/types'

/** The card at the other end of a link: an entry, a chapter or a note. */
export interface Other {
  id: Id
  /** What it goes by. */
  name: string
  entry?: CodexEntry
  /** A chapter's place in the book, from 1; 0 for anything else. */
  number: number
  /** Who or what it is, in its own words: an entry's summary, a chapter's synopsis. */
  about: string
}

/** Look up the card at the other end of a link; null when it's gone. */
export function otherOf(project: Project, id: Id): Other | null {
  const entry = project.codex[id]
  if (entry) return { id, name: entryLabel(project, entry), entry, number: 0, about: entry.summary.trim() }
  const chapter = project.chapters[id]
  if (chapter) return { id, name: chapter.title.trim() || 'Untitled', number: project.chapterOrder.indexOf(id) + 1, about: chapter.synopsis.trim() }
  const note = project.notes?.[id]
  if (!note) return null
  const words = note.text.trim().replace(/\s+/g, ' ')
  return { id, name: words ? `“${words.slice(0, 40)}${words.length > 40 ? '…' : ''}”` : 'A note', number: 0, about: '' }
}
