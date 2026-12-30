/**
 * Edits from the chat: the pure parts. When the writer has a passage selected,
 * the companion may answer a request like "tighten this" with proposed edits
 * instead of a pasted rewrite. Her reply carries them in a fenced block:
 *
 * ```edits
 * [{"quote": "exact words", "replacement": "new words", "note": "why"}]
 * ```
 *
 * (or as a call of the `edit_text` tool; see chatTools.ts).
 *
 * The block is taken out of what the chat shows and becomes a card of
 * suggestions; each one is found in the text by its quote (never by
 * position) and changes nothing until the writer accepts it.
 */

/** One change the companion proposed, as parsed from her reply. */
export interface ProposedEdit {
  /** Exact words from the passage. When adding: the end of the paragraph it follows ('' for the end of the chapter). */
  quote: string
  /** What to put in their place ('' deletes them). */
  replacement: string
  /** A few words on why, if she gave any. */
  note: string
  /** New prose to put in after the quote's paragraph, rather than a change to the quote. */
  add?: true
}

/** Most characters of a selection sent with a message. */
export const MAX_PASSAGE_CHARS = 12_000

/**
 * The system-prompt section that attaches the writer's selection, or the
 * whole chapter, and says how to propose changes to it.
 * @param opts.max - Most characters to include (more for a chapter in a large window).
 * @param opts.proseOnly - The reply is to be prose for the chapter, so there are no edits to propose.
 * @param opts.tools - Changes are proposed with a tool call rather than a block in the reply.
 */
export function passageInstructions(passage: string, opts: { chapter?: boolean; max?: number; proseOnly?: boolean; tools?: boolean } = {}): string {
  const max = opts.max ?? MAX_PASSAGE_CHARS
  const clipped = passage.length > max
  const text = clipped ? passage.slice(0, max) : passage
  const what = opts.chapter ? 'The writer is asking about the chapter they have open. Its text' : 'The writer has selected this passage from the chapter'
  const attached = [`${what}${clipped ? ' (its start; the rest was cut for length)' : ''}:`, `"""${text}"""`]
  if (opts.proseOnly) return attached.join('\n')
  if (opts.tools) return [...attached, '', 'If they ask you to change it (fix, tighten, reword, revise, cut, and so on), call edit_text; do not paste a rewrite. If they are not asking for changes, just answer.'].join('\n')
  return [
    ...attached,
    '',
    'If they ask you to change it (fix, tighten, reword, cut, and so on), do not paste a rewrite.',
    'Say in a sentence or two what you would change, then list the changes in a fenced block like this:',
    '```edits',
    '[{"quote": "exact words copied from the passage", "replacement": "the new words", "note": "why, in a few words"}]',
    '```',
    'Copy each quote exactly, from within one paragraph, and keep it as short as the change allows.',
    'An empty replacement deletes the quote. If they are not asking for changes, just answer, with no block.',
  ].join('\n')
}

const OPEN = /```\s*edits\b/i

/**
 * Split a reply into what the chat shows and the edits it carries. Works on a
 * reply still streaming in: from the block's opening fence on, nothing is
 * shown, and `pending` says the edits are still arriving.
 * Also accepts the edits in a ```json block whose items have quote/replacement.
 */
export function splitEdits(reply: string): { text: string; edits: ProposedEdit[]; pending: boolean } {
  const open = OPEN.exec(reply)
  if (open) {
    const rest = reply.slice(open.index + open[0].length)
    const close = rest.indexOf('```')
    const text = (reply.slice(0, open.index) + (close === -1 ? '' : rest.slice(close + 3))).trim()
    if (close === -1) return { text, edits: [], pending: true }
    return { text, edits: parseEdits(rest.slice(0, close)), pending: false }
  }
  // A model that ignored the fence's name: a json block of quote/replacement items.
  const json = /```(?:json)?\s*(\[[\s\S]*?\])\s*```/i.exec(reply)
  if (json) {
    const edits = parseEdits(json[1])
    if (edits.length) return { text: (reply.slice(0, json.index) + reply.slice(json.index + json[0].length)).trim(), edits, pending: false }
  }
  return { text: reply.trim(), edits: [], pending: false }
}

/** Read the block's JSON into edits, dropping malformed and no-op items. */
export function parseEdits(block: string): ProposedEdit[] {
  let data: unknown
  try {
    const start = block.indexOf('[')
    const end = block.lastIndexOf(']')
    data = JSON.parse(start !== -1 && end > start ? block.slice(start, end + 1) : block)
  } catch {
    return []
  }
  return Array.isArray(data) ? editsFrom(data) : []
}

/** Read items into edits, dropping malformed and no-op ones. */
export function editsFrom(data: unknown[]): ProposedEdit[] {
  const out: ProposedEdit[] = []
  for (const item of data) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const quote = typeof o.quote === 'string' ? o.quote : ''
    const replacement = typeof o.replacement === 'string' ? o.replacement : typeof o.with === 'string' ? o.with : null
    if (!quote.trim() || replacement === null || replacement === quote) continue
    const note = typeof o.note === 'string' ? o.note.trim() : typeof o.message === 'string' ? o.message.trim() : ''
    out.push({ quote, replacement, note })
  }
  return out
}

/**
 * A rewrite of a passage as one edit a paragraph: the first with the first,
 * and so on. Paragraphs left over at the end of the new text go in with the
 * last one; ones left over in the old text are cut.
 */
export function pairParagraphs(before: string, after: string): ProposedEdit[] {
  const lines = (s: string) => s.split(/\n+/).map((l) => l.trim()).filter(Boolean)
  const [a, b] = [lines(before), lines(after)]
  return a.flatMap((quote, i) => {
    const replacement = i === a.length - 1 ? b.slice(i).join('\n\n') : (b[i] ?? '')
    return replacement === quote ? [] : [{ quote, replacement, note: '' }]
  })
}

/** A run of words in a word diff. */
export interface DiffPart {
  kind: 'same' | 'del' | 'add'
  text: string
}

/** Words and the spaces after them, so joining the parts gives back the text. */
export const tokens = (s: string) => s.match(/\S+\s*|\s+/g) ?? []

/**
 * A word-level diff of `before` into `after`, for showing a proposed edit:
 * unchanged runs, removed runs and added runs, in reading order. One or two
 * unchanged words between changes count as changed.
 * (Longest common subsequence on words; edits are short, so this stays cheap.)
 */
export function wordDiff(before: string, after: string): DiffPart[] {
  const a = tokens(before)
  const b = tokens(after)
  const key = (t: string) => t.trim()
  // lcs[i][j]: common words in a[i..] and b[j..].
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = key(a[i]) === key(b[j]) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
    }
  }
  // Runs of kept and changed words, each with its old and its new text.
  const runs: { kept: boolean; old: string; new: string; words: number }[] = []
  const push = (kept: boolean, was: string, now: string) => {
    const last = runs[runs.length - 1]
    if (last?.kept === kept) {
      last.old += was
      last.new += now
      last.words++
    } else runs.push({ kept, old: was, new: now, words: 1 })
  }
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && key(a[i]) === key(b[j])) push(true, a[i++], b[j++])
    else if (i < a.length && (j === b.length || lcs[i + 1][j] >= lcs[i][j + 1])) push(false, a[i++], '')
    else push(false, '', b[j++])
  }
  // A word or two left standing between changes reads as confetti: the change runs through them.
  const joined: typeof runs = []
  runs.forEach((run, n) => {
    const kept = run.kept && (run.words > 2 || n === 0 || n === runs.length - 1)
    const last = joined[joined.length - 1]
    if (last && last.kept === kept) {
      last.old += run.old
      last.new += run.new
    } else joined.push({ ...run, kept })
  })
  // Removals before additions, as a reader expects ("~~quick~~ fast").
  return joined.flatMap((run): DiffPart[] => (run.kept ? [{ kind: 'same', text: run.new }] : [...(run.old ? [{ kind: 'del' as const, text: run.old }] : []), ...(run.new ? [{ kind: 'add' as const, text: run.new }] : [])]))
}
