import type { ChapterStatus } from './types'

/** Chapter statuses in workflow order, with display labels (for selects and menus). */
export const CHAPTER_STATUSES: { value: ChapterStatus; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'revising', label: 'Revising' },
  { value: 'done', label: 'Done' },
]

/**
 * Parse a word target typed by the writer ("3,000", "2.5k", "1 500").
 * @returns a positive whole number, or undefined for empty or invalid input (no target).
 */
export function parseWordTarget(text: string): number | undefined {
  const t = text.trim().toLowerCase().replace(/[\s,_]/g, '')
  if (!t) return undefined
  const k = t.endsWith('k')
  const n = Number(k ? t.slice(0, -1) : t) * (k ? 1000 : 1)
  return Number.isFinite(n) && n >= 1 ? Math.round(n) : undefined
}
