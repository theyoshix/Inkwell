/**
 * Writing statistics, as pure functions over a project and its writing log.
 * Dates are local calendar days written `YYYY-MM-DD`, because "today" means
 * the writer's today, not UTC's.
 */
import type { ChapterStatus, Project, WritingGoals } from '@/domain/types'

/** The local calendar day of `date` as `YYYY-MM-DD`. */
export function localDay(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Parse a `YYYY-MM-DD` day as local midnight, or null if it isn't a real date. */
export function parseDay(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day.trim())
  if (!m) return null
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return localDay(date) === day.trim() ? date : null
}

/** The day `n` days after `day` (negative for before). */
export function addDays(day: string, n: number): string {
  const date = parseDay(day)!
  date.setDate(date.getDate() + n)
  return localDay(date)
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  const a = parseDay(from)!
  const b = parseDay(to)!
  // Round: a daylight-saving change makes one day 23 or 25 hours long.
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

/** Total words in the manuscript (every chapter). */
export function manuscriptWords(project: Project): number {
  return project.chapterOrder.reduce((n, id) => n + (project.chapters[id]?.wordCount ?? 0), 0)
}

/**
 * Net words written between two versions of a project. Only chapters present
 * in both count, so deleting a chapter isn't "writing" minus 3,000 words, and a
 * new chapter starts at zero anyway.
 */
export function wordsWritten(before: Project, after: Project): number {
  if (before.chapters === after.chapters) return 0
  let delta = 0
  for (const [id, chapter] of Object.entries(after.chapters)) {
    const old = before.chapters[id]
    if (old && old.wordCount !== chapter.wordCount) delta += chapter.wordCount - old.wordCount
  }
  return delta
}

/** One day of the writing log, for charts. */
export interface DayWords {
  day: string
  words: number
}

/** The last `count` days ending with `today`, oldest first, with 0 for days not in the log. */
export function recentDays(log: Record<string, number> | undefined, today: string, count: number): DayWords[] {
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i - count + 1)
    return { day, words: log?.[day] ?? 0 }
  })
}

/**
 * Consecutive days with writing, ending today, or yesterday if nothing is
 * written yet today (the streak isn't broken until the day is over).
 * A day counts when it reaches the daily goal, or has any words if there's no goal.
 */
export function streak(log: Record<string, number> | undefined, today: string, dailyGoal?: number): number {
  const counts = (day: string) => (log?.[day] ?? 0) >= (dailyGoal && dailyGoal > 0 ? dailyGoal : 1)
  let day = counts(today) ? today : addDays(today, -1)
  let n = 0
  while (counts(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}

/** Progress toward the project goal and the pace needed to meet the deadline. */
export interface GoalProgress {
  /** 0..1, capped. */
  fraction: number
  remaining: number
  /** Days left including today, if there's a deadline that hasn't passed. */
  daysLeft?: number
  /** Words per day needed from today to finish on the deadline. */
  pace?: number
  /** The deadline is before today. */
  overdue: boolean
}

/**
 * How far the manuscript is toward `goals.projectWords`.
 * @returns null when there's no project word goal.
 */
export function goalProgress(goals: WritingGoals | undefined, total: number, today: string): GoalProgress | null {
  const target = goals?.projectWords
  if (!target || target <= 0) return null
  const remaining = Math.max(0, target - total)
  const progress: GoalProgress = { fraction: Math.min(1, total / target), remaining, overdue: false }
  if (goals.deadline && parseDay(goals.deadline)) {
    const days = daysBetween(today, goals.deadline) + 1
    if (days <= 0) progress.overdue = remaining > 0
    else {
      progress.daysLeft = days
      progress.pace = Math.ceil(remaining / days)
    }
  }
  return progress
}

/** Chapters and words per status, in workflow order. */
export function byStatus(project: Project): { status: ChapterStatus; chapters: number; words: number }[] {
  const order: ChapterStatus[] = ['draft', 'revising', 'done']
  return order.map((status) => {
    const chapters = project.chapterOrder.map((id) => project.chapters[id]).filter((c) => c?.status === status)
    return { status, chapters: chapters.length, words: chapters.reduce((n, c) => n + c.wordCount, 0) }
  })
}
