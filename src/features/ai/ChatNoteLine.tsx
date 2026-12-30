import { useState } from 'react'
import { Icon } from '@/ui'
import { useAiStore } from './aiStore'
import { cleanNote, NOTE_MAX_CHARS } from './chatNote'

/**
 * The line in a long conversation where the note takes over: everything above
 * it reaches the model as the note alone. Opens to read the note and put it right.
 */
export function ChatNoteLine({ turnId, note, name }: { turnId: string; note: string; name: string }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(note)
  const [from, setFrom] = useState(note)
  // Written anew meanwhile.
  if (from !== note) {
    setFrom(note)
    setText(note)
  }
  const keep = () => {
    const next = cleanNote(text)
    setText(next)
    if (next !== note) useAiStore.setState((s) => ({ turns: s.turns.map((t) => (t.id === turnId ? { ...t, note: next } : t)) }))
  }
  return (
    <div className="ai-note">
      <button className="ai-note-line" aria-expanded={open} onClick={() => setOpen((v) => !v)} data-tip={open ? undefined : `The conversation outgrew the model. ${name} goes by a note of what’s above, and the exact words of what’s below`}>
        <span>{name} remembers this as a note</span>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={13} />
      </button>
      {open && (
        <>
          <textarea aria-label={`${name}’s note of the earlier conversation`} value={text} maxLength={NOTE_MAX_CHARS} rows={8} onChange={(e) => setText(e.target.value)} onBlur={keep} />
          <p className="muted">Change anything that’s wrong; it’s kept as you leave the box.</p>
        </>
      )}
    </div>
  )
}
