/**
 * Whether a selection in the prose looks like a name to add to the codex
 * (used by "Add to codex" in the manuscript's right-click menu).
 */
import type { CodexEntry, Id } from '@/domain/types'

/** Longest selection still offered as a name. */
const MAX_WORDS = 6
const MAX_CHARS = 60

/**
 * The name a selection would make, or null when it doesn't look like one (too
 * long, several lines, nothing left after trimming) or the codex already
 * knows it. Quotes, trailing punctuation and a possessive are trimmed
 * ("“Voss's,”" → "Voss").
 */
export function nameFromSelection(selection: string, codex: Record<Id, CodexEntry>): string | null {
  if (!selection || selection.includes('\n') || selection.length > MAX_CHARS * 2) return null
  const name = selection
    .trim()
    .replace(/^[\s"'“”‘’«»([{]+/u, '')
    .replace(/[\s"'“”‘’«»)\]}.,;:!?…—–-]+$/u, '')
    .replace(/['’]s$/u, '')
    .trim()
  if (!name || name.length > MAX_CHARS || name.split(/\s+/).length > MAX_WORDS || !/\p{L}/u.test(name)) return null
  const lower = name.toLowerCase()
  const known = Object.values(codex).some((e) => [e.name, ...e.aliases].some((n) => n.trim().toLowerCase() === lower))
  return known ? null : name
}
