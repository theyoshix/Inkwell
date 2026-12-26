/**
 * Read-through notes: the companion reads a chapter like a first reader and
 * leaves notes in the margin, as comments on the passages they're about (see
 * features/comments). The pure parts: the prompt and reading the reply.
 *
 * As with proofreading, the model never returns positions: each note quotes
 * a few words from a numbered paragraph, and we find them ourselves
 * (`locateQuote`). A note whose words can't be found isn't placed anywhere.
 */
import type { ChatMessage } from '@/features/ai/providers'
import { extractJson } from '@/features/proofread/proofread'

/** One note as the model wrote it (validated). */
export interface RawNote {
  /** 1-based paragraph number within the request. */
  p: number
  /** A few exact words from that paragraph. */
  quote: string
  note: string
}

/** Most characters of prose per request: enough of the chapter to read it as a whole. */
export const READ_BATCH_CHARS = 6000

/** Most notes asked for per request, so the margin stays readable. */
export const NOTES_PER_BATCH = 3

/** Longest note kept; longer ones are cut at a sentence. */
const NOTE_MAX = 600

/** What the companion knows about the chapter she's reading. */
export interface ReadContext {
  /** The companion's own system prompt opening (`companionPrompt`). */
  persona: string
  title: string
  synopsis: string
  /** Whose eyes the chapter is seen through (`povContext`). */
  pov?: string
  /** Who and what appears in the chapter, with a line about each. */
  cast: { name: string; summary: string }[]
  /** What the writer asked her to look for, if anything. */
  focus?: string
  /** Which part this is (1-based) and how many there are. */
  part: number
  parts: number
}

/** The chat messages for one part of the chapter, its paragraphs numbered from 1. */
export function readThroughMessages(ctx: ReadContext, paragraphs: string[]): ChatMessage[] {
  const system = [
    ctx.persona,
    '',
    "You are reading a chapter of the writer's novel as a thoughtful first reader, and leaving notes in its margin.",
    'Note what is worth saying: what works and why, what confuses, pacing, tension, clarity, a character acting out of keeping, a detail that contradicts what came before.',
    'Leave spelling and grammar alone (proofreading covers that). Never rewrite their prose: point, ask, suggest.',
    `At most ${NOTES_PER_BATCH} notes for this part. Fewer is better than filler; reply [] if nothing stands out.`,
    'Write each note in your own voice in one to three sentences, without actions in asterisks.',
    'Reply with only a JSON array and no other text. Each item is an object:',
    '{"p": paragraph number, "quote": the exact words the note is about, copied from that paragraph (3 to 12 words), "note": your note}',
  ].join('\n')
  const about = [
    `Chapter: “${ctx.title || 'Untitled'}”${ctx.synopsis ? `: ${ctx.synopsis}` : ''}`,
    ctx.pov ? `Point of view: ${ctx.pov}` : '',
    ctx.parts > 1 ? `This is part ${ctx.part} of ${ctx.parts}.` : '',
    ctx.cast.length ? `In this chapter: ${ctx.cast.map((c) => (c.summary ? `${c.name} (${c.summary})` : c.name)).join('; ')}` : '',
    ctx.focus ? `The writer asked you to look for: ${ctx.focus}` : '',
  ].filter(Boolean)
  const prose = paragraphs.map((text, i) => `[${i + 1}] ${text.replaceAll('￼', '\n')}`).join('\n\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: `${about.join('\n')}\n\n${prose}` },
  ]
}

/** A note cut to length at a sentence, if it can be. */
function clipNote(note: string): string {
  if (note.length <= NOTE_MAX) return note
  const cut = note.slice(0, NOTE_MAX)
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '))
  return end > NOTE_MAX / 2 ? cut.slice(0, end + 1) : `${cut.trimEnd()}…`
}

/**
 * Read the reply into notes, dropping malformed ones and any past the limit.
 * Accepts a bare array or `{ "notes": [...] }`.
 * @throws if no JSON can be found at all.
 */
export function parseNotes(reply: string, paragraphCount: number): RawNote[] {
  const data = extractJson(reply)
  const list = Array.isArray(data) ? data : Array.isArray((data as { notes?: unknown })?.notes) ? (data as { notes: unknown[] }).notes : []
  const out: RawNote[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const p = Number(o.p ?? o.paragraph)
    const quote = typeof o.quote === 'string' ? o.quote.trim() : ''
    const note = typeof o.note === 'string' ? o.note.trim() : typeof o.comment === 'string' ? o.comment.trim() : ''
    if (!Number.isInteger(p) || p < 1 || p > paragraphCount || !quote || !note) continue
    out.push({ p, quote, note: clipNote(note) })
    if (out.length === NOTES_PER_BATCH) break
  }
  return out
}
