/**
 * The chapter strip on an entry's panel and floating card, worked out without
 * React: one slot for each chapter of the book, with how often the entry is
 * named there and which of its details change there. Moving along the strip
 * picks the chapter the details read as of (ChapterStrip.tsx draws it,
 * useChapterPick.ts keeps the pick).
 */
import type { CodexEntry, Id, Project } from '@/domain/types'
import type { Appearances } from '@/features/canvas/storyMap'
import { chapterPovs } from '@/features/pov/pov'
import { changesOf } from './facts'

/** One chapter on the strip. */
export interface StripChapter {
  chapterId: Id
  /** Position in the book (0-based). */
  index: number
  title: string
  /** How many times the entry is named there (0: not in it). */
  count: number
  /** The chapter, or a scene of it, is seen through them. */
  pov?: boolean
  /** The details that change from this chapter on. */
  changes: string[]
}

/** The slot before the first chapter, where the starting values are (chapters count from 0). */
export const START_SLOT = -1

/** A chapter's number and title, short: "Ch 3: The Wake". */
export function chapterShort(index: number, title: string): string {
  return `Ch ${index + 1}${title.trim() ? `: ${title.trim()}` : ''}`
}

/** Every chapter of the book in order, as an entry's strip shows it. */
export function stripOf(entry: CodexEntry, project: Project, apps: Appearances): StripChapter[] {
  const counts = apps.counts[entry.id] ?? {}
  const changed = new Map<Id, string[]>()
  for (const c of changesOf(entry, project)) changed.set(c.chapterId, [...(changed.get(c.chapterId) ?? []), c.field])
  return project.chapterOrder.flatMap((chapterId, index) => {
    const chapter = project.chapters[chapterId]
    return chapter ? [{ chapterId, index, title: chapter.title, count: counts[chapterId] ?? 0, ...(chapterPovs(chapter, project.codex).some((e) => e.id === entry.id) && { pov: true }), changes: changed.get(chapterId) ?? [] }] : []
  })
}

/** This many mentions fill the strip's height, unless some chapter has more. */
const FULL = 8
/** The height of a single mention in a busy book: always enough to see. */
const LEAST = 0.18

/**
 * How tall a chapter's bar is, from 0 to 1. Bars are measured against the
 * chapter that names the entry most, or a few mentions if that's more, so a
 * name dropped once doesn't fill the strip.
 */
export function barHeight(count: number, most: number): number {
  return count <= 0 ? 0 : LEAST + (1 - LEAST) * Math.min(1, count / Math.max(most, FULL))
}

/** Which of `slots` equal slots is under `x`, measured from the strip's left edge. Past either end is the slot at that end. */
export function slotAt(x: number, width: number, slots: number): number {
  if (slots <= 0 || width <= 0) return 0
  return Math.min(slots - 1, Math.max(0, Math.floor((x / width) * slots)))
}

/** How often, in words: "once", "twice", "7 times". */
export function timesNamed(count: number): string {
  return count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`
}

/** How an entry is in a chapter, in words: whose eyes it's seen through, or how often they're named. */
export function presence(c: { count: number; pov?: boolean }): string {
  return c.pov ? 'point of view' : timesNamed(c.count)
}

/** The nearest chapters before and after one that name the entry ("Last seen in 13, back in 22"). */
export function around(strip: StripChapter[], at: number): { before?: StripChapter; after?: StripChapter } {
  const named = (c: StripChapter) => c.count > 0
  return { before: strip.slice(0, Math.max(0, at)).filter(named).at(-1), after: strip.slice(at + 1).find(named) }
}

/**
 * Where a key moves to on the strip, or null for keys that don't move it.
 * Arrows go one chapter at a time, Home and End to the ends, Page Up and
 * Page Down to the next and previous chapter that names the entry.
 * @param first - The first slot: 0, or START_SLOT when there's one before the first chapter.
 */
export function stripKey(key: string, at: number, strip: StripChapter[], first: number): number | null {
  const last = strip.length - 1
  const { before, after } = around(strip, at)
  switch (key) {
    case 'ArrowRight':
    case 'ArrowUp':
      return Math.min(last, at + 1)
    case 'ArrowLeft':
    case 'ArrowDown':
      return Math.max(first, at - 1)
    case 'Home':
      return first
    case 'End':
      return last
    case 'PageUp':
      return after ? strip.indexOf(after) : at
    case 'PageDown':
      return before ? strip.indexOf(before) : at
    default:
      return null
  }
}

/** A few words joined as a sentence would: "Status", "Status and Goal", "Status, Goal and Fear". */
function listed(words: string[]): string {
  return words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

/** A slot in words, for its tooltip and for screen readers: "Ch 3: The Wake · twice · Status changes". */
export function slotSummary(c: StripChapter): string {
  return [
    chapterShort(c.index, c.title),
    c.count > 0 ? presence(c) : 'not in this one',
    ...(c.changes.length ? [`${listed(c.changes)} ${c.changes.length === 1 ? 'changes' : 'change'}`] : []),
  ].join(' · ')
}
