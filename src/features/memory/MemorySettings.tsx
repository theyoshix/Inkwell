import type { CompanionMemory } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { askConfirm, askText, Switch, usePrefsStore } from '@/ui'
import { MEMORY_MAX_CHARS, type MemoryPlace } from './memory'
import { editMemory, forgetEverything, forgetMemory, remember, useMemoryStore } from './memoryStore'
import './memory.css'

const EMPTY: CompanionMemory[] = []

/** One place's memories, each editable and forgettable, with Add. */
function MemoryList({ place, title, items, name, canAdd }: { place: MemoryPlace; title: string; items: CompanionMemory[]; name: string; canAdd: boolean }) {
  const add = async () => {
    const text = await askText({ title: `Remember ${place === 'you' ? 'about you' : 'about this book'}`, label: `What should ${name} remember?`, confirmLabel: 'Remember' })
    if (text?.trim()) remember(place, text)
  }
  const edit = async (m: CompanionMemory) => {
    const text = await askText({ title: 'Change this memory', label: `Up to ${MEMORY_MAX_CHARS} characters (empty forgets it)`, initial: m.text, confirmLabel: 'Save' })
    if (text !== null) editMemory(place, m.id, text)
  }
  return (
    <div className="memory-list">
      <div className="memory-list-head">
        <span>{title}</span>
        {canAdd && <button onClick={() => void add()}>Add…</button>}
      </div>
      {items.length === 0 ? (
        <p className="muted memory-empty">Nothing yet.</p>
      ) : (
        <ul>
          {items.map((m) => (
            <li key={m.id} className="memory-item">
              <span className="memory-text">{m.text}</span>
              <button className="icon-btn" data-tip="Change it" aria-label={`Change “${m.text}”`} onClick={() => void edit(m)}>
                ✎
              </button>
              <button className="icon-btn" data-tip="Forget it" aria-label={`Forget “${m.text}”`} onClick={() => forgetMemory(place, m.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Settings → Companion → Memory: memory on or off, what she remembers (to
 * change or forget, one at a time or all at once), and keeping this book's
 * conversation between sessions.
 */
export function MemorySettings({ name }: { name: string }) {
  const on = usePrefsStore((s) => s.companionMemory)
  const you = useMemoryStore((s) => s.you)
  const book = useProjectStore((s) => s.project.memories ?? EMPTY)
  const keepChat = useProjectStore((s) => !!s.project.keepChat)
  const saved = useProjectStore((s) => !!s.location)
  const stored = you.length > 0 || book.length > 0

  const forgetAll = async () => {
    const ok = await askConfirm({
      title: 'Forget everything?',
      message: `${name} forgets everything remembered about you, and about this book. Other books keep theirs until you forget them there. This can't be undone.`,
      confirmLabel: 'Forget everything',
      danger: true,
    })
    if (ok) forgetEverything()
  }
  const toggleChat = async (keep: boolean) => {
    if (!keep) {
      const ok = await askConfirm({
        title: 'Stop keeping this conversation?',
        message: "The saved conversation is deleted from the book's folder. Today's stays in the panel until you close Inkwell or start a new one.",
        confirmLabel: 'Stop and delete',
        danger: true,
      })
      if (!ok) return
    }
    useProjectStore.getState().setKeepChat(keep)
  }

  return (
    <div className="memory-settings">
      <Switch label={`Let ${name} remember what I ask`} checked={on} onChange={(companionMemory) => usePrefsStore.getState().set({ companionMemory })} />
      {/* Off, what's still stored stays in view (unused) until it's forgotten. */}
      {!on && stored && <p className="muted memory-empty">Memory is off, so {name} isn't given these. They're still stored until you forget them.</p>}
      {(on || stored) && (
        <>
          <MemoryList place="you" title="About you (every book, this computer only)" items={you} name={name} canAdd={on} />
          <MemoryList place="book" title="About this book (kept in its folder)" items={book} name={name} canAdd={on} />
          <div className="memory-foot">
            <button className="danger" disabled={!stored} onClick={() => void forgetAll()}>
              Forget everything
            </button>
          </div>
        </>
      )}
      <Switch label="Keep this book's conversation between sessions" checked={keepChat} disabled={!saved} onChange={(keep) => void toggleChat(keep)} />
      {!saved && <p className="muted memory-empty">Save the book first: the conversation is kept in its folder.</p>}
    </div>
  )
}
