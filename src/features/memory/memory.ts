/**
 * Companion memory, the pure parts. Off unless the writer turns it on
 * (Settings → Companion → Memory). Nothing is remembered on its own: the
 * companion offers a "remember" action, shown as a card the writer
 * confirms, or the writer adds one in Settings. Two places:
 *
 * - **this book** (`Project.memories`, in project.json, so it moves and is
 *   encrypted with the book): "Mira's arc is about forgiveness";
 * - **you** (memoryStore.ts, on this computer only): "British spelling",
 *   "be blunt about pacing".
 *
 * Memories go into her background for the chat only (not asides, read-
 * throughs or wrap-ups), with the instruction to use them, never recite
 * them or bring them up unasked.
 */
import type { CompanionMemory } from '@/domain/types'

/** Where a memory is kept: with the book, or with you (every book). */
export type MemoryPlace = 'book' | 'you'

/** Longest memory kept, in characters: a line or two, not a transcript. */
export const MEMORY_MAX_CHARS = 300
/** Most memories kept in each place; the oldest go first. */
export const MEMORY_LIMIT = 50

/** A memory's text tidied: one line, trimmed, at most MEMORY_MAX_CHARS. Empty when there's nothing to keep. */
export function cleanMemory(text: string): string {
  const one = text.replace(/\s+/g, ' ').trim()
  return one.length > MEMORY_MAX_CHARS ? `${one.slice(0, MEMORY_MAX_CHARS - 1)}…` : one
}

const fold = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/**
 * `list` with `text` remembered: added last, unless the same thing is already
 * there (then unchanged). The oldest go past MEMORY_LIMIT.
 */
export function withMemory(list: CompanionMemory[], text: string, now = Date.now(), id: string = crypto.randomUUID()): CompanionMemory[] {
  const clean = cleanMemory(text)
  if (!clean || list.some((m) => fold(m.text) === fold(clean))) return list
  return [...list, { id, text: clean, at: now }].slice(-MEMORY_LIMIT)
}

/** `list` with one memory's text changed (an empty text forgets it). */
export function withEdited(list: CompanionMemory[], id: string, text: string): CompanionMemory[] {
  const clean = cleanMemory(text)
  return clean ? list.map((m) => (m.id === id ? { ...m, text: clean } : m)) : list.filter((m) => m.id !== id)
}

/**
 * The system-prompt section with what she remembers, or '' when there's
 * nothing. Says plainly how to use it: quietly, never as a recap.
 */
export function memoryPrompt(book: CompanionMemory[], you: CompanionMemory[]): string {
  if (!book.length && !you.length) return ''
  const lines = [
    'Things the writer asked you to remember. Let them shape your answers when they matter; never list them, quote them back or bring them up on your own.',
  ]
  if (you.length) lines.push('About the writer:', ...you.map((m) => `- ${m.text}`))
  if (book.length) lines.push('About this book:', ...book.map((m) => `- ${m.text}`))
  return lines.join('\n')
}

/** The system-prompt line that says she can offer to remember things (memory on). */
export const REMEMBER_HINT =
  'When the writer asks you to remember something (a preference, a decision about the story), offer the "remember" action. Only when they ask, or clearly state a lasting preference; never for passing remarks or anything personal they did not ask you to keep.'
