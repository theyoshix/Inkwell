/** A character's own lines from the book: what a rehearsal voices them from. */
import type { Id, Project } from '@/domain/types'
import { dialogueLines, type DialogueLine } from '@/features/dialogue/dialogue'

const known = new WeakMap<Project, DialogueLine[]>()

/** What a character says up to a chapter (all of it without one), in book order. Lines only guessed to be theirs are left out. */
export function linesOf(project: Project, id: Id, chapterId?: Id): (DialogueLine & { sure: boolean })[] {
  let lines = known.get(project)
  if (!lines) known.set(project, (lines = dialogueLines(project)))
  const at = chapterId ? project.chapterOrder.indexOf(chapterId) : -1
  const upTo = new Set(at < 0 ? project.chapterOrder : project.chapterOrder.slice(0, at + 1))
  return lines.filter((l) => l.speaker === id && l.how !== 'guess' && upTo.has(l.chapterId)).map((l) => ({ ...l, sure: l.how === 'set' }))
}
