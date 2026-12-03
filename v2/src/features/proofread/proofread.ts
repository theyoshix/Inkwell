/**
 * Proofreading by Lunaris: the pure parts. Splitting paragraphs into requests,
 * the prompt, reading the model's JSON, and finding each quoted passage in its
 * paragraph. No editor or network code here, so all of it is unit-tested.
 *
 * The model never returns positions. It returns `{ p, quote, replacement,
 * message }`, and we find `quote` inside paragraph `p` ourselves. Anything we
 * can't find exactly is reported as "couldn't place" rather than guessed.
 */
import type { ChatMessage } from '@/features/ai/providers'

/** What kind of problem an issue is. Drives its underline color. */
export type ProofKind = 'spelling' | 'grammar' | 'punctuation' | 'style'

/** One issue as the model reported it (validated). */
export interface RawIssue {
  /** 1-based paragraph number within the request. */
  p: number
  /** Exact words from the paragraph. */
  quote: string
  /** Corrected text for `quote`, or null when it's advice only. */
  replacement: string | null
  message: string
  kind: ProofKind
}

/** A paragraph sent for proofreading. */
export interface ProofParagraph {
  /** Text with leaf nodes (hard breaks) as U+FFFC, so offsets match document positions. */
  text: string
}

/** Most characters of prose per request. Small local models do better with short inputs. */
export const MAX_BATCH_CHARS = 2400

/**
 * Group paragraphs into requests of at most `maxChars` characters each. A
 * paragraph longer than that gets a request of its own (never split mid-sentence).
 * @returns indexes into `paragraphs`, per batch.
 */
export function batchParagraphs(paragraphs: ProofParagraph[], maxChars = MAX_BATCH_CHARS): number[][] {
  const batches: number[][] = []
  let current: number[] = []
  let size = 0
  paragraphs.forEach((para, i) => {
    if (current.length && size + para.text.length > maxChars) {
      batches.push(current)
      current = []
      size = 0
    }
    current.push(i)
    size += para.text.length
  })
  if (current.length) batches.push(current)
  return batches
}

/**
 * The chat messages for one batch.
 * @param paragraphs - The batch, numbered from 1 in the prompt.
 * @param knownWords - Names and invented words that are correct as written.
 * @param houseStyle - The book's house style as rules (`styleRules`), if it has one.
 */
export function proofreadMessages(paragraphs: string[], knownWords: string[], houseStyle: string[] = []): ChatMessage[] {
  const system = [
    'You are a careful copy editor for a novel. Find real errors: spelling, grammar, punctuation, and clearly awkward wording.',
    "Respect the author's voice. Do not flag dialect in dialogue, deliberate sentence fragments, or style choices that are not errors.",
    knownWords.length ? `These names and words are spelled correctly: ${knownWords.join(', ')}.` : '',
    houseStyle.length ? `The book's house style (going against it is an error):\n${houseStyle.map((r) => `- ${r}`).join('\n')}` : '',
    'Reply with only a JSON array and no other text. Each item is an object:',
    '{"p": paragraph number, "quote": the exact words with the error, copied from that paragraph (1 to 8 words),',
    ' "replacement": the corrected words for the quote, or null if it is advice only,',
    ' "message": a short explanation, "kind": "spelling" | "grammar" | "punctuation" | "style"}',
    'If there are no errors, reply [].',
  ].filter(Boolean).join('\n')
  const user = paragraphs.map((text, i) => `[${i + 1}] ${text.replaceAll('￼', '\n')}`).join('\n\n')
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
}

const KINDS: ProofKind[] = ['spelling', 'grammar', 'punctuation', 'style']

/**
 * Pull the JSON out of a reply that may have reasoning, code fences or chatter
 * around it (proofreading, read-through notes).
 * @throws when there's no JSON in it.
 */
export function extractJson(reply: string): unknown {
  let text = reply.replace(/<think>[\s\S]*?<\/think>/gi, '')
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  if (fence) text = fence[1]
  for (const [open, close] of [['[', ']'], ['{', '}']]) {
    const start = text.indexOf(open)
    const end = text.lastIndexOf(close)
    if (start === -1 || end <= start) continue
    try {
      return JSON.parse(text.slice(start, end + 1))
    } catch {
      // try the other shape
    }
  }
  throw new Error("The model's reply wasn't the list it was asked for.")
}

/**
 * Read the model's reply into issues, dropping malformed or no-op items.
 * Accepts a bare array or `{ "issues": [...] }`.
 * @throws if no JSON can be found at all.
 */
export function parseIssues(reply: string, paragraphCount: number): RawIssue[] {
  const data = extractJson(reply)
  const list = Array.isArray(data) ? data : Array.isArray((data as { issues?: unknown })?.issues) ? (data as { issues: unknown[] }).issues : []
  const out: RawIssue[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const p = Number(o.p ?? o.paragraph)
    const quote = typeof o.quote === 'string' ? o.quote.trim() : ''
    const replacement = typeof o.replacement === 'string' ? o.replacement : null
    const message = typeof o.message === 'string' ? o.message.trim() : ''
    if (!Number.isInteger(p) || p < 1 || p > paragraphCount || !quote) continue
    if (replacement !== null && replacement.trim() === quote) continue // "fix" that changes nothing
    const kind = KINDS.includes(o.kind as ProofKind) ? (o.kind as ProofKind) : 'grammar'
    out.push({ p, quote, replacement, message: message || 'Possible error', kind })
  }
  return out
}

/** Straight quotes for curly ones, 1:1 so string offsets are preserved. */
const fold = (s: string) => s.replace(/[‘’‚‛′]/g, "'").replace(/[“”„‟″]/g, '"')

/**
 * Find `quote` in a paragraph. Tries an exact match, then one that ignores
 * curly vs straight quotes, then one that also ignores case. Skips ranges
 * already used by other issues, so two issues quoting the same word land on
 * different occurrences.
 * @returns character offsets in `text`, or null if it isn't there.
 */
export function locateQuote(text: string, quote: string, taken: { from: number; to: number }[] = []): { from: number; to: number } | null {
  const free = (from: number, to: number) => !taken.some((t) => from < t.to && to > t.from)
  const attempts: [string, string][] = [
    [text, quote],
    [fold(text), fold(quote)],
  ]
  const lower: [string, string] = [fold(text).toLowerCase(), fold(quote).toLowerCase()]
  // Lower-casing can change length for a few scripts; only use it when it doesn't.
  if (lower[0].length === text.length && lower[1].length === quote.length) attempts.push(lower)

  for (const [hay, needle] of attempts) {
    let at = hay.indexOf(needle)
    while (at !== -1) {
      if (free(at, at + needle.length)) return { from: at, to: at + needle.length }
      at = hay.indexOf(needle, at + 1)
    }
  }
  return null
}
