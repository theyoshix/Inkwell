import type { Editor } from '@tiptap/react'
import { NodeSelection } from '@tiptap/pm/state'
import type { JSONContent } from '@tiptap/react'
import { findNote } from './noteNode'
import { useNoteEditorStore } from './noteEditorStore'
import { notesOf } from './notes'

/**
 * The chapter's notes under its last line, numbered as in the prose. With an
 * editor, each opens its note for writing; without one (reading mode) they're
 * just listed.
 */
export function ChapterNotes({ content, editor }: { content: JSONContent | undefined; editor?: Editor }) {
  const notes = notesOf(content)
  if (!notes.length) return null
  const open = (id: string) => {
    if (!editor || editor.isDestroyed) return
    const found = findNote(editor.state.doc, id)
    if (!found) return
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, found.pos)).scrollIntoView())
    useNoteEditorStore.getState().open(id)
  }
  return (
    <section className="chapter-notes" aria-label="Notes">
      <h2>Notes</h2>
      <ol>
        {notes.map((note) => (
          <li key={note.id}>
            {editor ? (
              <button className="chapter-note" onClick={() => open(note.id)} data-tip="Edit this note">
                {note.text || <span className="muted">Empty note</span>}
              </button>
            ) : (
              <span className="chapter-note">{note.text || <span className="muted">Empty note</span>}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
