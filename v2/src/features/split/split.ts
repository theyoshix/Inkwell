/**
 * Split view's pure parts: which chapter to show beside the one being
 * written, and the canvas notes that belong to a chapter (linked to it on the
 * canvas), with a way to add one.
 */
import { newId, type CanvasNote, type Id, type Project } from '@/domain/types'

/** What the pane beside the page shows: another chapter, or the open chapter's notes. */
export type SplitSide = { kind: 'chapter'; chapterId: Id } | { kind: 'notes' }

/** The chapter to show beside `activeId` at first: the next one, else the one before; null with no other chapter. */
export function besideChapter(order: readonly Id[], activeId: Id | null): Id | null {
  const i = activeId ? order.indexOf(activeId) : -1
  if (i < 0) return order[0] ?? null
  return order[i + 1] ?? order[i - 1] ?? null
}

/** Every canvas note linked to a chapter, empty ones too, in the order they were linked. */
export function chapterCanvasNotes(project: Pick<Project, 'notes' | 'relationships'>, chapterId: Id): CanvasNote[] {
  const notes = project.notes ?? {}
  const out: CanvasNote[] = []
  for (const r of project.relationships) {
    const other = r.from === chapterId ? r.to : r.to === chapterId ? r.from : null
    const note = other ? notes[other] : undefined
    if (note && !out.includes(note)) out.push(note)
  }
  return out
}

/**
 * The project with a new, empty canvas note linked to a chapter (the canvas
 * places it near the chapter's card the next time it's shown).
 * @returns the project and the note's id.
 */
export function addChapterNote(project: Project, chapterId: Id): { project: Project; noteId: Id } {
  const noteId = newId('nt')
  return {
    noteId,
    project: {
      ...project,
      notes: { ...project.notes, [noteId]: { id: noteId, text: '' } },
      relationships: [...project.relationships, { id: newId('rel'), from: chapterId, to: noteId, label: '' }],
    },
  }
}
