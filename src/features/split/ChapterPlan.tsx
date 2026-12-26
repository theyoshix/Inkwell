import { useEffect, useRef, useState } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { openScene } from '@/features/scenes/openScene'
import { chapterScenes } from '@/features/scenes/scenes'
import { threadColor } from '@/features/threads/threadActions'
import { plotNotesOf } from '@/features/threads/threads'
import '@/features/threads/threads.css'
import { askDelete } from '@/ui'
import { addChapterNote, chapterCanvasNotes } from './split'

/**
 * The open chapter's notes beside the page: its scenes and their summaries
 * (click one to go to it), what the plot grid plans for it, and the canvas notes linked to it, to read and
 * edit while writing. A note added here is linked to the chapter and shows on
 * the canvas too.
 */
export function ChapterPlan({ chapterId }: { chapterId: Id }) {
  const chapter = useProjectStore((s) => s.project.chapters[chapterId])
  const project = useProjectStore((s) => s.project)
  const notes = chapterCanvasNotes(project, chapterId)
  const [added, setAdded] = useState<Id | null>(null)
  const fields = useRef(new Map<Id, HTMLTextAreaElement>())

  // A note just added gets the cursor.
  useEffect(() => {
    if (added) fields.current.get(added)?.focus()
  }, [added])

  if (!chapter) return null
  const scenes = chapterScenes(chapter)
  const plot = plotNotesOf(project, chapter)
  const add = () => {
    let noteId: Id | null = null
    useProjectStore.getState().change(
      (p) => {
        const out = addChapterNote(p, chapterId)
        noteId = out.noteId
        return out.project
      },
      { label: 'add a note to the chapter' },
    )
    setAdded(noteId)
  }
  const remove = async (id: Id) => {
    if (await askDelete({ title: 'Delete this note?', message: 'It goes from the canvas too.', confirmLabel: 'Delete', danger: true })) useProjectStore.getState().deleteNote(id)
  }

  return (
    <div className="split-plan">
      {chapter.synopsis && <p className="split-synopsis">{chapter.synopsis}</p>}

      {scenes.length > 1 && (
        <section className="split-section">
          <h3>Scenes</h3>
          <ol className="split-scenes">
            {scenes.map((sc) => (
              <li key={sc.key}>
                <button className="split-scene" onClick={() => void openScene(chapterId, sc.key)} data-tip="Go to this scene">
                  {sc.summary || <span className="muted">No summary yet</span>}
                  <span className="muted split-scene-words">{sc.words.toLocaleString()} words</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {plot.length > 0 && (
        <section className="split-section">
          <h3>Plot</h3>
          {plot.map(({ thread, text }) => (
            <p key={thread.id} className="split-plot">
              <span className="thread-swatch" style={{ background: threadColor(thread) }} aria-hidden /> <strong>{thread.name}</strong> {text}
            </p>
          ))}
        </section>
      )}

      <section className="split-section">
        <h3>Notes on the canvas</h3>
        {notes.length === 0 && <p className="split-empty">Notes linked to this chapter on the canvas show here. Add one for a reminder, a question or a plan.</p>}
        {notes.map((note) => (
          <div key={note.id} className="split-note">
            <textarea
              ref={(el) => {
                if (el) fields.current.set(note.id, el)
                else fields.current.delete(note.id)
              }}
              value={note.text}
              rows={Math.min(8, Math.max(2, note.text.split('\n').length))}
              placeholder="A note"
              aria-label="Note"
              onChange={(e) => useProjectStore.getState().updateNote(note.id, e.target.value)}
            />
            <button className="icon-btn" onClick={() => void remove(note.id)} aria-label="Delete this note" data-tip="Delete">
              ×
            </button>
          </div>
        ))}
        <button className="split-add" onClick={add}>
          Add a note
        </button>
      </section>
    </div>
  )
}
