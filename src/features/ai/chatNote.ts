/**
 * Remembering a long conversation. The chat goes to the model word for word
 * for as long as it fits its share of the window. Past that, the oldest
 * messages are folded into a short note of what was decided, what the writer
 * wants and what's still open; the rest stay as they were said.
 *
 * Only the chat is ever folded. Chapters and codex entries are read afresh
 * for each message, so a note that has drifted can't stand in for the book.
 *
 * The note sits on the last message it covers (`ConversationTurn.note`), so
 * it's kept, cleared and encrypted with the conversation.
 */
import { estimateTokens } from '@/lib/text/words'
import type { ConversationTurn } from './aiStore'
import { splitActions } from './chatActions'
import { replyReserve } from './context/window'
import { splitEdits } from './edits'
import type { ChatMessage } from './providers'

/** Longest note kept, in characters: about 300 words. */
export const NOTE_MAX_CHARS = 2000
/** Most tokens of conversation sent, however large the window: more is slow, may cost, and loses a model's attention. */
const CHAT_MOST = 32768
/** With less room than this the note would be rewritten at nearly every message: the oldest are left out instead. */
const TOO_SMALL = 800
/** Characters of one message the note is made from, and of a draft (its words aren't what matters later). */
const MESSAGE_CHARS = 2000
const DRAFT_CHARS = 300
/** Most requests one fold may take. A longer conversation (brought back, or a much smaller window) is folded from its latest part. */
const MOST_PIECES = 4

const cost = (text: string) => estimateTokens(text) + 4

/** Tokens the conversation may use: half the window at most, less when the rest of the request (`fixed`) leaves less. */
export function chatRoom(window: number, fixed: number): number {
  return Math.min(CHAT_MOST, Math.floor(window / 2), window - replyReserve(window) - fixed)
}

/** The messages that are part of the conversation with the model. */
const spoken = (turns: ConversationTurn[]) => turns.filter((t) => !t.error && !t.local)

/** The messages about one book: the panel can still show talk about the one open before it. */
export const aboutBook = (turns: ConversationTurn[], bookId: string) => turns.filter((t) => t.bookId === undefined || t.bookId === bookId)

/** The conversation as it goes to the model: the note on what came before, if there is one, and the messages since. */
export function sinceNote(turns: ConversationTurn[]): { note: string; recent: ConversationTurn[] } {
  const at = turns.findLastIndex((t) => typeof t.note === 'string')
  return { note: turns[at]?.note ?? '', recent: spoken(turns.slice(at + 1)) }
}

/**
 * The messages to fold into the note now: none while everything fits in
 * `room` tokens. Otherwise enough of the oldest that the rest take half of
 * it, so it's a while until the next time. The last exchange always stays.
 */
export function toFold(turns: ConversationTurn[], room: number): ConversationTurn[] {
  const { note, recent } = sinceNote(turns)
  if (room < TOO_SMALL || cost(note) + recent.reduce((n, t) => n + cost(t.content), 0) <= room) return []
  let start = recent.length
  let kept = 0
  for (let i = recent.length - 1; i >= 0; i--) {
    kept += cost(recent[i].content)
    if (recent[i].role !== 'user') continue
    if (start < recent.length && kept > room / 2) break
    start = i
  }
  return recent.slice(0, start)
}

/** One message as the note-taker reads it. */
function line(turn: ConversationTurn): string {
  const said = turn.role === 'user' ? turn.content : splitActions(splitEdits(turn.content).text).text
  const max = turn.prose ? DRAFT_CHARS : MESSAGE_CHARS
  const short = said.length > max ? `${said.slice(0, max)}…` : said
  const about = turn.attached ? ` (about the passage “${turn.attached.slice(0, 120)}”)` : ''
  return `${turn.role === 'user' ? `WRITER${about}` : turn.prose ? 'COMPANION (offering a draft)' : 'COMPANION'}: ${short}`
}

/** The folded messages as text, in pieces the model can take in. */
export function notePieces(turns: ConversationTurn[], window: number): string[] {
  const max = Math.max(4000, window * 2)
  const pieces: string[] = []
  for (const text of turns.map(line)) {
    const last = pieces.length - 1
    if (last >= 0 && pieces[last].length + text.length < max) pieces[last] += `\n\n${text}`
    else pieces.push(text)
  }
  return pieces.slice(-MOST_PIECES)
}

/** The request that brings the note up to date with a piece of the conversation. */
export function noteMessages(note: string, piece: string): ChatMessage[] {
  return [
    {
      role: 'system',
      content: [
        'You keep a short note of the conversation between a novelist and their writing companion, so the companion can carry on when the earlier messages are gone. Bring the note up to date with the messages you are given.',
        '- Keep what will matter later: what the WRITER decided, how they want things done, what they asked for that is not finished, and questions left open.',
        '- A suggestion by the COMPANION is not a decision. Leave it out unless the WRITER agreed to it, or mark it as an idea still open.',
        '- When something was changed later, keep only how it stands now.',
        '- Do not retell the story or describe its chapters and characters: the companion reads those from the book itself.',
        '- Add nothing that was not said. Keep names and numbers exactly.',
        '- Write short lines starting with "- ", at most 200 words in all, in the language of the conversation. Reply with the note alone.',
      ].join('\n'),
    },
    { role: 'user', content: `The note so far:\n${note || '(nothing yet)'}\n\nThe messages to add:\n\n${piece}` },
  ]
}

/** A note as it's kept: trimmed, without a code fence, at most NOTE_MAX_CHARS (cut at a line). */
export function cleanNote(text: string): string {
  const note = text.replace(/^\s*```\w*\n?|```\s*$/g, '').trim()
  if (note.length <= NOTE_MAX_CHARS) return note
  const cut = note.slice(0, NOTE_MAX_CHARS)
  return cut.slice(0, cut.lastIndexOf('\n') > 0 ? cut.lastIndexOf('\n') : undefined).trim()
}

/** The turns with the book's note moved to `id`, the last message it now covers. */
export function withNote(turns: ConversationTurn[], id: string, note: string): ConversationTurn[] {
  const book = turns.find((t) => t.id === id)?.bookId
  return turns.map((t) => (t.id === id ? { ...t, note } : t.note === undefined || t.bookId !== book ? t : { ...t, note: undefined }))
}

/** The system-prompt section with the note, or '' without one. */
export function notePrompt(note: string): string {
  if (!note.trim()) return ''
  return `Your note of the earlier part of this conversation. Use it where it matters and don't bring it up otherwise. If it disagrees with the story notes or a chapter's text, those are right:\n${note}`
}
