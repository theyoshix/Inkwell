/**
 * The context engine. Instead of pasting the whole codex into every prompt
 * (v1's approach, which overflows small local models), it picks the entries
 * that matter right now and fits them into a token budget:
 *
 *   1. pinned entries (always)
 *   2. entries mentioned in the selection
 *   3. whoever the chapter is seen through (an "I" never says their name)
 *   4. the writer's own canvas notes linked to the chapter, if they chose
 *      to share them (Settings → Companion)
 *   5. entries mentioned in the surrounding chapter text
 *   6. what links two entries that are both in by now, and the writer's note on them
 *
 * Most-relevant entries go first, so if the budget runs out, the least
 * relevant ones are the ones dropped.
 */
import { kindInfo, kindNoun } from '@/domain/kinds'
import type { ToldLink } from '@/features/codex/linkTime'
import type { CanvasNote, Chapter, CodexEntry, CustomKind, Id, Language, Project } from '@/domain/types'
import { wordsExplained } from '@/features/languages/languages'
import type { PovContext } from '@/features/pov/pov'
import { plotNotesOf } from '@/features/threads/threads'
import { mentionCount } from '@/lib/text/mentions'
import { estimateTokens } from '@/lib/text/words'

/** What the context engine looks at for one request. */
export interface ContextInput {
  codex: CodexEntry[]
  chapter?: Pick<Chapter, 'title' | 'synopsis' | 'mood'>
  /** When it happens, as a date of the story's calendar (`chapterDate`). */
  when?: string
  /** Whose eyes the chapter is seen through (`povContext`). */
  pov?: PovContext
  /** Plain text of the active chapter (or the part around the cursor). */
  chapterText: string
  selection: string
  /** Ids the writer explicitly pinned for this conversation. */
  pinnedIds?: string[]
  /** Canvas notes linked to the chapter (`linkedNotes`), when the writer shares them. */
  notes?: CanvasNote[]
  /** What links entries at this point in the story, and the writer's notes on them: those between two entries that are both sent go along. */
  links?: ToldLink[]
  /** Max tokens for header + notes. Default 1500, sized for small local models. */
  tokenBudget?: number
  /** The story's own languages: the meaning of any of their words in the text goes along. */
  languages?: Language[]
  /** The book's own kinds, so their entries are labeled by name ("[spell]"). */
  kinds?: CustomKind[]
}

/** The engine's result. */
export interface BuiltContext {
  /** Ready to append to the system prompt. */
  text: string
  /** Entries that fit, most relevant first (shown as "Used N notes"). */
  included: CodexEntry[]
  /** Relevant entries that didn't fit the budget. */
  dropped: CodexEntry[]
  /** Linked notes that fit. */
  includedNotes: CanvasNote[]
  /** Estimated tokens used. */
  tokens: number
}

/** How many times any of the entry's names appear in `text` as whole words. */
export function countMentions(entry: CodexEntry, text: string): number {
  return mentionCount([entry.name, ...entry.aliases], text)
}

/**
 * One compact line per entry, e.g.
 * `- [character] Mira (aka the thief): A young courier… | Voice: dry, quick`
 */
export function formatEntry(entry: CodexEntry, kinds?: CustomKind[]): string {
  const fields = Object.entries(entry.fields)
    .filter(([, v]) => v.trim())
    .map(([k, v]) => ` | ${k}: ${v}`)
    .join('')
  const aka = entry.aliases.length ? ` (aka ${entry.aliases.join(', ')})` : ''
  return `- [${kindNoun(kindInfo({ kinds }, entry.kind))}] ${entry.name.trim() || 'Unnamed'}${aka}: ${entry.summary}${fields}`
}

/** Longest note sent; longer ones are cut. */
export const NOTE_CONTEXT_MAX = 600

/** Score of a note linked to the chapter: above entries the chapter merely mentions, below the selection's. */
const LINKED_NOTE_SCORE = 40

/** Score of whoever the chapter is seen through: just above the linked notes. */
const POV_SCORE = 45

/**
 * The writer's own notes on a chapter: what the plot grid plans for it
 * ("The heist: Mira hides the key"), then the canvas notes linked to it, in
 * the order they were linked. Empty notes are left out.
 */
export function linkedNotes(project: Pick<Project, 'notes' | 'relationships'> & Partial<Pick<Project, 'chapters' | 'threads'>>, chapterId: Id): CanvasNote[] {
  const notes = project.notes ?? {}
  const chapter = project.chapters?.[chapterId]
  const out: CanvasNote[] = chapter ? plotNotesOf(project, chapter).map(({ thread, text }) => ({ id: `${chapterId}:${thread.id}`, text: `${thread.name}: ${text}` })) : []
  for (const r of project.relationships) {
    const other = r.from === chapterId ? r.to : r.to === chapterId ? r.from : null
    const note = other ? notes[other] : undefined
    if (note?.text.trim() && !out.includes(note)) out.push(note)
  }
  return out
}

/** A note on one line: its line breaks joined with " / ", cut at `NOTE_CONTEXT_MAX`. */
function oneLine(note: string): string {
  const text = note.trim().replace(/\s*\n\s*/g, ' / ')
  return text.length > NOTE_CONTEXT_MAX ? `${text.slice(0, NOTE_CONTEXT_MAX - 1).trimEnd()}…` : text
}

/** One line per note, its line breaks joined with " / " and cut at `NOTE_CONTEXT_MAX`. */
export function formatNote(note: CanvasNote): string {
  return `- ${oneLine(note.text)}`
}

/** A short name for a note, for "Seeing": its first line, in quotes, cut at 30 characters. */
export function noteLabel(note: CanvasNote): string {
  const first = note.text.trim().split('\n')[0].trim()
  return `“${first.length > 30 ? `${first.slice(0, 29).trimEnd()}…` : first}”`
}

/**
 * Rank codex entries by relevance and fit them into the token budget.
 * Score = pinned 1000 + mentions in selection x 50 + mentions in chapter x 1;
 * entries scoring 0 are left out entirely. Linked notes score 40 each, so
 * they come before entries the chapter only mentions now and then, and whoever
 * the chapter is seen through 45.
 *
 * @param input - Codex, chapter, text and selection to look at.
 * @returns The prompt text plus which entries were included or dropped.
 */
export function buildContext(input: ContextInput): BuiltContext {
  const budget = input.tokenBudget ?? 1500
  const pinned = new Set(input.pinnedIds ?? [])
  const eyes = new Set(input.pov?.ids)

  type Ranked = { entry: CodexEntry; note?: undefined; score: number } | { entry?: undefined; note: CanvasNote; score: number }
  const ranked: Ranked[] = [
    ...input.codex.map((entry) => {
      const inSelection = countMentions(entry, input.selection)
      const inChapter = countMentions(entry, input.chapterText)
      const isPinned = pinned.has(entry.id) || entry.pinned === true
      return { entry, score: (isPinned ? 1000 : 0) + inSelection * 50 + (eyes.has(entry.id) ? POV_SCORE : 0) + inChapter }
    }),
    // Notes in the order they were linked: the earlier one wins a tie.
    ...(input.notes ?? []).map((note, i) => ({ note, score: LINKED_NOTE_SCORE - i / 1000 })),
  ]
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)

  const header: string[] = []
  if (input.chapter) {
    header.push(`Current chapter: "${input.chapter.title}"`)
    if (input.chapter.synopsis) header.push(`Synopsis: ${input.chapter.synopsis}`)
    if (input.when) header.push(`When it happens: ${input.when}`)
    if (input.chapter.mood) header.push(`Intended mood: ${input.chapter.mood}`)
  }

  if (input.pov) header.push(`Point of view: ${input.pov.text}. Prose for this chapter stays with what they see, know and feel.`)

  const explained = wordsExplained(input.languages, `${input.selection}\n${input.chapterText}`)
  if (explained) header.push(explained)

  let used = estimateTokens(header.join('\n'))
  const included: CodexEntry[] = []
  const dropped: CodexEntry[] = []
  const includedNotes: CanvasNote[] = []
  const lines: string[] = []
  const noteLines: string[] = []

  for (const r of ranked) {
    const line = r.entry ? formatEntry(r.entry, input.kinds) : formatNote(r.note)
    const cost = estimateTokens(line) + 1
    if (used + cost > budget) {
      if (r.entry) dropped.push(r.entry)
      continue
    }
    used += cost
    if (r.entry) {
      included.push(r.entry)
      lines.push(line)
    } else {
      includedNotes.push(r.note)
      noteLines.push(line)
    }
  }

  // What's between two of them, as far as there's room.
  const sent = new Map(included.map((e) => [e.id, e.name.trim() || 'Unnamed']))
  const pairLines: string[] = []
  for (const r of input.links ?? []) {
    const [a, b] = [sent.get(r.from), sent.get(r.to)]
    const told = [r.says?.trim(), r.note?.trim() && oneLine(r.note)].filter(Boolean).join('. ')
    if (!a || !b || !told) continue
    const line = `- ${a} and ${b}: ${told}`
    const cost = estimateTokens(line) + 1
    if (used + cost > budget) continue
    used += cost
    pairLines.push(line)
  }

  const sections = [...header]
  if (lines.length) sections.push('', 'Relevant story notes:', ...lines)
  if (pairLines.length) sections.push('', "What's between them at this point in the story, with the writer's own notes:", ...pairLines)
  if (noteLines.length) sections.push('', "The writer's own notes linked to this chapter (their reminders and plans, not prose):", ...noteLines)
  return { text: sections.join('\n'), included, dropped, includedNotes, tokens: used }
}
