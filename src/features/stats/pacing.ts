/**
 * Pacing: how long each chapter runs (and its scenes), and who appears where
 * across the book. Pure, for the Pacing section of the stats dialog.
 */
import type { Id, Project } from '@/domain/types'
import type { Appearances } from '@/features/canvas/storyMap'
import { chapterScenes } from '@/features/scenes/scenes'

/** One chapter's length. */
export interface ChapterLength {
  chapterId: Id
  /** Its place in the manuscript, from 1. */
  number: number
  title: string
  words: number
  /**
   * Words in each scene, in order, scaled so they add up to `words` (scene
   * counts and the chapter's own count are made slightly differently).
   * A chapter without breaks is one scene.
   */
  scenes: number[]
}

/** Chapter lengths in manuscript order, and their average. */
export interface Lengths {
  chapters: ChapterLength[]
  /** Average words per chapter (0 with none). */
  average: number
  longest: number
}

/** Every chapter's length, with its scenes. */
export function chapterLengths(project: Pick<Project, 'chapterOrder' | 'chapters'>): Lengths {
  const chapters = project.chapterOrder.flatMap((id, i): ChapterLength[] => {
    const c = project.chapters[id]
    if (!c) return []
    const words = Math.max(0, c.wordCount)
    const parts = chapterScenes(c).map((s) => s.words)
    const sum = parts.reduce((a, b) => a + b, 0)
    const scenes = parts.length > 1 && sum > 0 ? parts.map((w) => (w / sum) * words) : [words]
    return [{ chapterId: id, number: i + 1, title: c.title, words, scenes }]
  })
  const total = chapters.reduce((n, c) => n + c.words, 0)
  return { chapters, average: chapters.length ? total / chapters.length : 0, longest: Math.max(0, ...chapters.map((c) => c.words)) }
}

/** One character's presence through the book. */
export interface CastRow {
  entryId: Id
  name: string
  /** Mentions in each chapter, in manuscript order (0 where absent). */
  counts: number[]
  /** Chapters they appear in. */
  chapters: number
  /** The most chapters in a row they're absent between their first and last appearance. */
  longestAway: number
}

/** Characters shown at most, the most widespread first. */
export const CAST_ROWS = 8

/**
 * Who appears where: the characters in the most chapters (then the most
 * mentioned), each with their mentions per chapter.
 */
export function castByChapter(project: Pick<Project, 'chapterOrder' | 'chapters' | 'codex'>, apps: Appearances, limit = CAST_ROWS): CastRow[] {
  const order = project.chapterOrder.filter((id) => project.chapters[id])
  return Object.values(project.codex)
    .filter((e) => e.kind === 'character')
    .map((e) => {
      const per = apps.counts[e.id] ?? {}
      const counts = order.map((id) => per[id] ?? 0)
      const at = counts.flatMap((n, i) => (n > 0 ? [i] : []))
      const longestAway = at.slice(1).reduce((most, i, k) => Math.max(most, i - at[k] - 1), 0)
      return { entryId: e.id, name: e.name, counts, chapters: at.length, longestAway, mentions: counts.reduce((a, b) => a + b, 0) }
    })
    .filter((r) => r.chapters > 0)
    .sort((a, b) => b.chapters - a.chapters || b.mentions - a.mentions || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(({ mentions: _m, ...row }) => row)
}

/**
 * How strongly to shade a cell, from its mention count: 0 (absent) to 4.
 * Steps rather than a straight scale, so one chatty chapter doesn't wash out
 * the rest.
 */
export function presenceStep(mentions: number): 0 | 1 | 2 | 3 | 4 {
  if (mentions <= 0) return 0
  if (mentions === 1) return 1
  if (mentions <= 3) return 2
  if (mentions <= 6) return 3
  return 4
}
