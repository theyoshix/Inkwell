import type { Editor } from '@tiptap/react'
import { TextSelection } from '@tiptap/pm/state'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { findNote, removeNote, saveNote } from './noteNode'
import { useNoteEditorStore } from './noteEditorStore'
import { cleanNoteText, notesOf } from './notes'

/** The note editor: a small card under the note being written in. */
export function NoteEditor({ editor }: { editor: Editor }) {
  const id = useNoteEditorStore((s) => s.id)
  const fresh = useNoteEditorStore((s) => s.fresh)
  return id ? <NoteCard key={id} editor={editor} id={id} fresh={fresh} /> : null
}

const WIDTH = 340

/** Put the cursor just after a note and give the page focus back. */
function returnTo(editor: Editor, id: string) {
  if (editor.isDestroyed) return
  const found = findNote(editor.state.doc, id)
  if (found) editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, found.pos + found.node.nodeSize)))
  editor.view.focus()
}

function NoteCard({ editor, id, fresh }: { editor: Editor; id: string; fresh: boolean }) {
  const close = useNoteEditorStore((s) => s.close)
  const [text, setText] = useState(() => (findNote(editor.state.doc, id)?.node.attrs.text as string | undefined) ?? '')
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null)
  const card = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const n = notesOf(editor.getJSON()).find((x) => x.id === id)?.n

  // Done (also Enter, or a click elsewhere): keep it. Cancel (Escape): leave it as it was.
  const finish = (keep: boolean) => {
    if (keep) saveNote(editor, id, cleanNoteText(text), fresh)
    else if (fresh) saveNote(editor, id, '', true)
    close()
    returnTo(editor, id)
  }
  const finishRef = useRef(finish)
  useLayoutEffect(() => {
    finishRef.current = finish
  })

  // Under the note (above it when there's no room), kept in view while the page scrolls.
  useLayoutEffect(() => {
    const place = () => {
      const marker = editor.view.dom.querySelector(`sup[data-note="${CSS.escape(id)}"]`)
      if (!marker) return
      const r = marker.getBoundingClientRect()
      const height = card.current?.offsetHeight ?? 150
      const below = r.bottom + 8 + height < window.innerHeight
      setPlace({ top: below ? r.bottom + 8 : Math.max(8, r.top - 8 - height), left: Math.min(Math.max(8, r.left - 24), window.innerWidth - WIDTH - 8) })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [editor, id])

  // Into the text, once whatever opened the card (a menu, a key) has finished with focus.
  useEffect(() => {
    const timer = setTimeout(() => {
      const el = area.current
      if (!el) return
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    })
    return () => clearTimeout(timer)
  }, [])

  // A click anywhere else keeps what was written.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (card.current && !card.current.contains(e.target as globalThis.Node)) finishRef.current(true)
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [])

  return (
    <div ref={card} className="note-card" role="dialog" aria-label={n ? `Note ${n}` : 'Note'} style={{ width: WIDTH, top: place?.top ?? -9999, left: place?.left ?? -9999 }}>
      <div className="note-card-head">{n ? `Note ${n}` : 'Note'}</div>
      <textarea
        ref={area}
        autoFocus
        rows={3}
        value={text}
        placeholder="The note, as it will read at the foot of the page or the end"
        aria-label="Note text"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            finish(true)
          } else if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            finish(false)
          }
        }}
      />
      <div className="note-card-actions">
        {!fresh && (
          <button
            className="note-card-delete"
            onClick={() => {
              close()
              removeNote(editor, id)
              editor.view.focus()
            }}
          >
            Delete note
          </button>
        )}
        <button onClick={() => finish(false)}>Cancel</button>
        <button className="primary" onClick={() => finish(true)}>
          Done
        </button>
      </div>
    </div>
  )
}
