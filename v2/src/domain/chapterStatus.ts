import type { ChapterMood, ChapterStatus } from './types'

/** Chapter statuses in workflow order, with display labels (for selects and menus). */
export const CHAPTER_STATUSES: { value: ChapterStatus; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'revising', label: 'Revising' },
  { value: 'done', label: 'Done' },
]

/** Chapter moods with display labels. Lunaris gets the chosen one as "Intended mood". */
export const CHAPTER_MOODS: { value: ChapterMood; label: string }[] = [
  { value: 'tense', label: 'Tense' },
  { value: 'melancholy', label: 'Melancholy' },
  { value: 'euphoric', label: 'Euphoric' },
  { value: 'mysterious', label: 'Mysterious' },
  { value: 'dread', label: 'Dread' },
  { value: 'wonder', label: 'Wonder' },
]

/** Select value meaning "no mood" (a Select can't hold undefined). */
export const NO_MOOD = 'none'

/** Options for a mood Select: "No mood" first, then every mood. */
export const MOOD_OPTIONS: { value: ChapterMood | typeof NO_MOOD; label: string }[] = [{ value: NO_MOOD, label: 'No mood' }, ...CHAPTER_MOODS]

/** Turn a mood Select value back into a chapter field. */
export const moodFromOption = (value: ChapterMood | typeof NO_MOOD): ChapterMood | undefined => (value === NO_MOOD ? undefined : value)

/** The display label of a mood. */
export const moodLabel = (mood: ChapterMood) => CHAPTER_MOODS.find((m) => m.value === mood)?.label ?? mood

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
