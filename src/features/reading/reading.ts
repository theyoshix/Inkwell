/**
 * Reading mode's arithmetic: how long the book takes to read, and how many
 * comments a chapter holds (read from its saved document, without an editor).
 */
import type { JSONContent } from '@tiptap/react'
import { COMMENT_MARK } from '@/features/comments/commentMark'

/** Words a minute for "about n min to read": a common silent-reading pace. */
export const READING_WPM = 250

/** "under a minute", "about 12 min" or "about 3 h 5 min" to read this many words. */
export function readingTime(words: number, wpm = READING_WPM): string {
  const minutes = Math.round(words / wpm)
  if (minutes < 1) return 'under a minute'
  if (minutes < 60) return `about ${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `about ${h} h ${m} min` : `about ${h} h`
}

/** Comments in a saved chapter document: open ones and resolved ones, each counted once. */
export function countComments(doc: JSONContent | undefined): { open: number; resolved: number } {
  const seen = new Map<string, boolean>()
  const walk = (node: JSONContent) => {
    for (const mark of node.marks ?? []) {
      if (mark.type !== COMMENT_MARK) continue
      const id = String(mark.attrs?.id ?? '')
      if (id && !seen.has(id)) seen.set(id, Boolean(mark.attrs?.resolved))
    }
    for (const child of node.content ?? []) walk(child)
  }
  if (doc) walk(doc)
  let resolved = 0
  for (const r of seen.values()) if (r) resolved++
  return { open: seen.size - resolved, resolved }
}
