/**
 * What can be done with a passage selected in reading mode: comment on it,
 * or open it in the writing view to fix it. Each chapter's read-only editor
 * registers itself here while it's on the page.
 *
 * Comments live in the chapter's document, so, as in the writing view, the
 * chapter's own editor undoes them (the project's undo never touches chapter
 * content). Reading mode keeps the order of changes across chapters, so
 * Ctrl+Z undoes the latest one, whichever chapter it was in.
 */
import type { Editor } from '@tiptap/core'
import type { Id } from '@/domain/types'
import { addCommentAt } from '@/features/comments/comments'
import { useCommentsStore } from '@/features/comments/commentsStore'
import { openChapterAt } from '@/features/editor/openEditor'
import { useReadingStore } from './readingStore'

const editors = new Map<Id, Editor>()
// Chapters in the order their comments changed, and the ones undone since (for redo).
let done: Id[] = []
let undone: Id[] = []

/** The meta prosemirror-history puts on its own undo and redo transactions. */
export const HISTORY_META = 'history$'

/** A comment changed in this chapter (not by undo or redo). */
export function noteReadingChange(chapterId: Id): void {
  done.push(chapterId)
  undone = []
}

/** Reading mode closed: its editors and their undo go with it. */
export function forgetReadingChanges(): void {
  done = []
  undone = []
}

/** Whether there's a comment change to undo (`'undo'`) or redo (`'redo'`) while reading. */
export function canStepReading(direction: 'undo' | 'redo'): boolean {
  const id = (direction === 'undo' ? done : undone).at(-1)
  return !!id && editors.has(id)
}

/**
 * Undo or redo the latest comment change made while reading.
 * @returns false when there's none.
 */
export function stepReading(direction: 'undo' | 'redo'): boolean {
  if (!canStepReading(direction)) return false
  const from = direction === 'undo' ? done : undone
  const to = direction === 'undo' ? undone : done
  const id = from.pop()!
  const editor = editors.get(id)!
  const ok = direction === 'undo' ? editor.commands.undo() : editor.commands.redo()
  if (ok) to.push(id)
  return ok
}

/** Note a chapter's reading editor (or, with null, that it's gone). */
export function registerReadingEditor(chapterId: Id, editor: Editor | null): void {
  if (editor) editors.set(chapterId, editor)
  else editors.delete(chapterId)
}

/** A chapter's reading editor, while reading mode shows it. */
export const readingEditor = (chapterId: Id): Editor | undefined => editors.get(chapterId)

/**
 * Comment on the selected passage and open its card for the note.
 * @returns false when nothing is selected.
 */
export function commentOnReadingSelection(): boolean {
  const selected = useReadingStore.getState().selected
  const editor = selected && editors.get(selected.chapterId)
  if (!selected || !editor) return false
  const id = addCommentAt(editor, selected.from, selected.to)
  if (!id) return false
  useReadingStore.getState().set({ selected: null })
  useCommentsStore.getState().set({ shown: true, activeId: id, editingId: id })
  return true
}

/**
 * Open the selected passage in the writing view, selected there.
 * @returns false when nothing is selected.
 */
export function editReadingSelection(): boolean {
  const selected = useReadingStore.getState().selected
  if (!selected) return false
  useReadingStore.getState().set({ selected: null })
  void openChapterAt(selected.chapterId, selected.from, selected.to)
  return true
}
