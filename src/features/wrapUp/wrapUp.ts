/**
 * Session wrap-up (opt-in): when the writer leaves a chapter they changed
 * today, the companion sums up what changed in two short lines, which can be
 * kept as a note. The pure parts: comparing the chapter with how it was when
 * it was opened today, the prompt, and reading the reply.
 *
 * Only today's writing is sent: the paragraphs that changed since the
 * chapter was first opened today. Never past conversations.
 */
import { wordDiff } from '@/features/ai/edits'
import type { ChatMessage } from '@/features/ai/providers'
import { countWords } from '@/lib/text/words'

/** Fewest words changed before a wrap-up is worth asking for. */
export const WRAP_UP_MIN_WORDS = 40

/** Most characters of changes sent. */
export const WRAP_UP_MAX_CHARS = 6000

/** Longest line kept from the reply. */
const LINE_MAX = 240

/** One change between the opening text and now. */
export type ParagraphChange =
  | { kind: 'added'; text: string }
  | { kind: 'removed'; text: string }
  | { kind: 'changed'; before: string; after: string }

/** What changed in a chapter, paragraph by paragraph, and how many words that touched. */
export interface ChapterChanges {
  changes: ParagraphChange[]
  /** Words added plus words removed (a rewritten word counts on both sides). */
  words: number
}

const paragraphs = (text: string) =>
  text
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean)

/**
 * Compare a chapter's text (one paragraph per line, as `docToText` gives it)
 * with how it was. Paragraphs found unchanged on both sides are left out;
 * the rest are paired in reading order, so an edited paragraph shows as
 * changed rather than as one removed and one added.
 */
export function chapterChanges(before: string, after: string): ChapterChanges {
  const was = paragraphs(before)
  const now = paragraphs(after)
  // Paragraphs present on both sides (counting repeats) are unchanged.
  const left = new Map<string, number>()
  for (const p of was) left.set(p, (left.get(p) ?? 0) + 1)
  const added: string[] = []
  for (const p of now) {
    const n = left.get(p) ?? 0
    if (n > 0) left.set(p, n - 1)
    else added.push(p)
  }
  const removed: string[] = []
  for (const p of was) {
    const n = left.get(p) ?? 0
    if (n > 0) {
      left.set(p, n - 1)
      removed.push(p)
    }
  }

  const changes: ParagraphChange[] = []
  let words = 0
  const pairs = Math.min(added.length, removed.length)
  for (let i = 0; i < pairs; i++) {
    changes.push({ kind: 'changed', before: removed[i], after: added[i] })
    for (const part of wordDiff(removed[i], added[i])) if (part.kind !== 'same') words += countWords(part.text)
  }
  for (const text of added.slice(pairs)) {
    changes.push({ kind: 'added', text })
    words += countWords(text)
  }
  for (const text of removed.slice(pairs)) {
    changes.push({ kind: 'removed', text })
    words += countWords(text)
  }
  return { changes, words }
}

/** Whether the changes are enough to sum up. */
export const worthWrapping = (c: ChapterChanges): boolean => c.words >= WRAP_UP_MIN_WORDS

/** The changes as text for the prompt, within `max` characters (later ones are dropped, and said to be). */
export function describeChanges(changes: ParagraphChange[], max = WRAP_UP_MAX_CHARS): string {
  const out: string[] = []
  let used = 0
  for (const c of changes) {
    const block = c.kind === 'added' ? `New:\n${c.text}` : c.kind === 'removed' ? `Cut:\n${c.text}` : `Was:\n${c.before}\nNow:\n${c.after}`
    if (used + block.length > max) {
      // Always send something, even if the first change alone is long.
      if (!out.length) out.push(block.slice(0, max))
      out.push(`(…and ${changes.length - out.length} more changes)`)
      break
    }
    out.push(block)
    used += block.length + 2
  }
  return out.join('\n\n')
}

/**
 * The messages asking for a two-line summary.
 * @param persona - The companion's system prompt opening (`companionPrompt`).
 */
export function wrapUpMessages(persona: string, title: string, changes: ParagraphChange[]): ChatMessage[] {
  const system = [
    persona,
    '',
    "The writer is leaving a chapter they worked on today. Sum up what they changed today, in your own voice, in exactly two short lines: what happened in the writing (what was added, cut or reworked), then one thing worth remembering next time (a thread left open, a choice they made). Describe; don't judge or suggest rewrites.",
    'Reply with only the two lines: no greeting, no heading, no list markers.',
  ].join('\n')
  const user = `Chapter: ${title}\n\nToday's changes:\n\n${describeChanges(changes)}`
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

/** Read the reply into at most two lines, without list markers, quotes or headings. */
export function parseWrapUp(reply: string): string[] {
  return reply
    .split('\n')
    .map((l) =>
      l
        .trim()
        .replace(/^(?:[-*•]|\d+[.)])\s+/, '')
        .replace(/^["“](.*)["”]$/, '$1')
        .trim(),
    )
    .filter((l) => l && !/^#+\s|^(?:summary|today)\s*:?\s*$/i.test(l))
    .slice(0, 2)
    .map((l) => (l.length > LINE_MAX ? `${l.slice(0, LINE_MAX - 1).trimEnd()}…` : l))
}

/** The note kept from a wrap-up: the chapter and day, then the two lines. */
export function wrapUpNote(title: string, day: string, lines: string[]): string {
  return [`${title}, ${day}`, ...lines].join('\n')
}
