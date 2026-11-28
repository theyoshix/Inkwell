/**
 * The context engine. Instead of pasting the whole codex into every prompt
 * (v1's approach, which overflows small local models), it picks the entries
 * that matter right now and fits them into a token budget:
 *
 *   1. pinned entries (always)
 *   2. entries mentioned in the selection
 *   3. entries mentioned in the surrounding chapter text
 *
 * Most-relevant entries go first, so if the budget runs out, the least
 * relevant ones are the ones dropped.
 */
import type { Chapter, CodexEntry } from '@/domain/types'
import { estimateTokens } from '@/lib/text/words'

/** What the context engine looks at for one request. */
export interface ContextInput {
  codex: CodexEntry[]
  chapter?: Pick<Chapter, 'title' | 'synopsis' | 'mood'>
  /** Plain text of the active chapter (or the part around the cursor). */
  chapterText: string
  selection: string
  /** Ids the writer explicitly pinned for this conversation. */
  pinnedIds?: string[]
  /** Max tokens for header + notes. Default 1500, sized for small local models. */
  tokenBudget?: number
}

/** The engine's result. */
export interface BuiltContext {
  /** Ready to append to the system prompt. */
  text: string
  /** Entries that fit, most relevant first (shown as "Used N notes"). */
  included: CodexEntry[]
  /** Relevant entries that didn't fit the budget. */
  dropped: CodexEntry[]
  /** Estimated tokens used. */
  tokens: number
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** How many times any of the entry's names appear in `text` as whole words. */
export function countMentions(entry: CodexEntry, text: string): number {
  if (!text) return 0
  let total = 0
  for (const name of [entry.name, ...entry.aliases]) {
    if (!name.trim()) continue
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, 'giu')
    total += text.match(re)?.length ?? 0
  }
  return total
}

/**
 * One compact line per entry, e.g.
 * `- [character] Mira (aka the thief): A young courier… | Voice: dry, quick`
 */
export function formatEntry(entry: CodexEntry): string {
  const fields = Object.entries(entry.fields)
    .filter(([, v]) => v.trim())
    .map(([k, v]) => ` | ${k}: ${v}`)
    .join('')
  const aka = entry.aliases.length ? ` (aka ${entry.aliases.join(', ')})` : ''
  return `- [${entry.kind}] ${entry.name}${aka}: ${entry.summary}${fields}`
}

/**
 * Rank codex entries by relevance and fit them into the token budget.
 * Score = pinned 1000 + mentions in selection x 50 + mentions in chapter x 1;
 * entries scoring 0 are left out entirely.
 *
 * @param input - Codex, chapter, text and selection to look at.
 * @returns The prompt text plus which entries were included or dropped.
 */
export function buildContext(input: ContextInput): BuiltContext {
  const budget = input.tokenBudget ?? 1500
  const pinned = new Set(input.pinnedIds ?? [])

  const ranked = input.codex
    .map((entry) => {
      const inSelection = countMentions(entry, input.selection)
      const inChapter = countMentions(entry, input.chapterText)
      const isPinned = pinned.has(entry.id) || entry.pinned === true
      const score = (isPinned ? 1000 : 0) + inSelection * 50 + inChapter
      return { entry, score }
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)

  const header: string[] = []
  if (input.chapter) {
    header.push(`Current chapter: "${input.chapter.title}"`)
    if (input.chapter.synopsis) header.push(`Synopsis: ${input.chapter.synopsis}`)
    if (input.chapter.mood) header.push(`Intended mood: ${input.chapter.mood}`)
  }

  let used = estimateTokens(header.join('\n'))
  const included: CodexEntry[] = []
  const dropped: CodexEntry[] = []
  const lines: string[] = []

  for (const { entry } of ranked) {
    const line = formatEntry(entry)
    const cost = estimateTokens(line) + 1
    if (used + cost > budget) {
      dropped.push(entry)
      continue
    }
    used += cost
    included.push(entry)
    lines.push(line)
  }

  const sections = [...header]
  if (lines.length) sections.push('', 'Relevant story notes:', ...lines)
  return { text: sections.join('\n'), included, dropped, tokens: used }
}
