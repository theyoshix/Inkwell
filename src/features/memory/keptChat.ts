/**
 * Keeping a book's companion conversation (opt-in, per book: Settings →
 * Companion → Memory). Off, the conversation lives only while Inkwell is
 * open, as before. On, it's written to the book's `chat.json` (encrypted with
 * the book) and comes back when the book is opened; turning it off deletes
 * the file. Leaving a book whose chat is kept clears the panel, so one book's
 * conversation never shows in another. Imported once by the app shell.
 */
import { useAiStore, type ConversationTurn } from '@/features/ai/aiStore'
import { projectRepository } from '@/features/project/repository'
import { useProjectStore } from '@/features/project/projectStore'

/** Most turns kept in chat.json: the latest ones. */
export const KEPT_TURNS = 200
const SAVE_DELAY_MS = 1000

/** Turns as they're kept: finished, not errors, the latest KEPT_TURNS, and the one with the note of what came before (ai/chatNote.ts). */
export function turnsToKeep(turns: ConversationTurn[]): ConversationTurn[] {
  const all = turns.filter((t) => !t.error && t.content.trim())
  const latest = all.slice(-KEPT_TURNS)
  const noted = all.findLast((t) => t.note !== undefined)
  return noted && !latest.includes(noted) ? [noted, ...latest] : latest
}

/** Turns read back from chat.json: only well-formed ones. */
export function keptTurns(raw: unknown[]): ConversationTurn[] {
  return raw.filter(
    (t): t is ConversationTurn =>
      !!t && typeof t === 'object' && typeof (t as ConversationTurn).id === 'string' && ((t as ConversationTurn).role === 'user' || (t as ConversationTurn).role === 'assistant') && typeof (t as ConversationTurn).content === 'string',
  )
}

let timer: ReturnType<typeof setTimeout> | undefined
// The turns as last loaded or saved, so loading them doesn't save them again.
let lastKept: ConversationTurn[] | null = null
// Which book (location) the panel's turns belong to while its chat is kept.
let keptFor: string | null = null

function scheduleSave() {
  clearTimeout(timer)
  timer = setTimeout(() => void saveNow(), SAVE_DELAY_MS)
}

/** Write the open book's conversation now, if it's kept. */
export async function saveNow(): Promise<void> {
  clearTimeout(timer)
  const { project, location } = useProjectStore.getState()
  if (!project.keepChat || !location || keptFor !== location) return
  const turns = useAiStore.getState().turns
  lastKept = turns
  const keep = turnsToKeep(turns)
  await projectRepository.saveChat(location, keep.length ? keep : null).catch(() => {})
}

/** Bring back the open book's kept conversation (when it has one). */
async function load(location: string) {
  keptFor = location
  const raw = await projectRepository.loadChat(location).catch(() => null)
  if (useProjectStore.getState().location !== location) return
  const turns = raw ? keptTurns(raw) : []
  lastKept = turns
  useAiStore.setState({ turns })
}

const stopProject = useProjectStore.subscribe((s, prev) => {
  const opened = s.location !== prev.location || s.project.id !== prev.project.id
  // Save as…: the same book in a new folder. Its conversation moves with it.
  if (opened && s.project.id === prev.project.id && prev.location && s.location && keptFor === prev.location && s.project.keepChat) {
    keptFor = s.location
    void saveNow()
    return
  }
  if (opened) {
    // Leaving a book whose chat is kept: it's saved, so the panel starts empty.
    if (keptFor && keptFor !== s.location) {
      clearTimeout(timer)
      keptFor = null
      lastKept = null
      useAiStore.setState({ turns: [] })
    }
    if (s.project.keepChat && s.location) void load(s.location)
    return
  }
  if (!s.location) return
  if (s.project.keepChat && !prev.project.keepChat) {
    // Turned on: keep what's in the panel now.
    keptFor = s.location
    void saveNow()
  } else if (!s.project.keepChat && prev.project.keepChat) {
    // Turned off: the file goes; the panel keeps today's conversation.
    clearTimeout(timer)
    keptFor = null
    lastKept = null
    void projectRepository.saveChat(s.location, null).catch(() => {})
  }
})

const stopTurns = useAiStore.subscribe((s, prev) => {
  if (s.turns === prev.turns || s.turns === lastKept || s.busy) return
  if (useProjectStore.getState().project.keepChat && keptFor) scheduleSave()
})

// A reply that finished streaming: save it (turns changed while busy were skipped).
const stopBusy = useAiStore.subscribe((s, prev) => {
  if (prev.busy && !s.busy && useProjectStore.getState().project.keepChat && keptFor) scheduleSave()
})

// A book already open when this loads (reopened at start).
{
  const { project, location } = useProjectStore.getState()
  if (project.keepChat && location) void load(location)
}

import.meta.hot?.dispose(() => {
  stopProject()
  stopTurns()
  stopBusy()
})
