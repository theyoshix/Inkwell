/**
 * Asides: the companion speaking up, briefly, while you write. Each comes from
 * the writing itself (the chapter, the goals, the codex), never from earlier
 * conversations, and each is worked out locally with no model call. This
 * module decides what's worth saying; the window decides when (after a pause
 * in typing) and how often (see `useAsides`).
 */
import type { Id, Project } from '@/domain/types'
import type { Appearances } from '@/features/canvas/storyMap'
import { quietThreads } from '@/features/threads/threads'

/** What an aside is about. Each kind can be turned off in Settings. */
export type AsideKind = 'target' | 'daily' | 'sitting' | 'absent' | 'thread'

/** The kinds of aside, for Settings. */
export const ASIDE_KINDS: readonly { id: AsideKind; label: string }[] = [
  { id: 'target', label: 'When a chapter reaches its word target' },
  { id: 'daily', label: "When you've written today's words" },
  { id: 'sitting', label: 'Every 500 words you write in a sitting' },
  { id: 'absent', label: "When someone important hasn't come up in a while" },
  { id: 'thread', label: 'When a plot thread has gone quiet' },
]

/** One thing to say. */
export interface Aside {
  kind: AsideKind
  text: string
  /** A card it's about, to offer a way to it. */
  cardId?: Id
  /** Ways to take it further, offered as chips once you reply. */
  followUps: string[]
}

/** How things stood when you opened the chapter: asides celebrate what changed since. */
export interface AsideStart {
  chapterWords: number
  todayWords: number
  /** Words written since the project was opened (this sitting). */
  sittingWords: number
}

/** Chapters someone has to be missing for before it's worth a word. */
const ABSENT_FOR = 3

/** A sitting milestone every this many words (needs no goals set up). */
export const SITTING_STEP = 500

/**
 * What's worth saying about the chapter being written, most notable first.
 * Milestones only count when they were crossed during this visit, so opening
 * a finished chapter says nothing.
 * @param sittingWords - Words written since the project was opened, now.
 */
export function noticeAsides(project: Project, chapterId: Id, start: AsideStart, today: string, apps: Appearances, sittingWords: number): Aside[] {
  const chapter = project.chapters[chapterId]
  if (!chapter) return []
  const out: Aside[] = []

  const target = chapter.target
  if (target && start.chapterWords < target && chapter.wordCount >= target) {
    out.push({ kind: 'target', text: `That's ${target.toLocaleString()} words: “${chapter.title}” has reached its target.`, cardId: chapterId, followUps: ['What should the next chapter do?', 'Anything to tighten before I move on?'] })
  }

  const daily = project.goals?.dailyWords
  const todayWords = project.writingLog?.[today] ?? 0
  if (daily && start.todayWords < daily && todayWords >= daily) {
    out.push({ kind: 'daily', text: `That's today's ${daily.toLocaleString()} words written.`, followUps: ['What should I pick up next time?'] })
  }

  // A sitting milestone: every 500 words since the project was opened, crossed during this visit.
  const reached = Math.floor(sittingWords / SITTING_STEP)
  if (reached >= 1 && reached > Math.floor(Math.max(0, start.sittingWords) / SITTING_STEP)) {
    out.push({
      kind: 'sitting',
      text: `That's ${(reached * SITTING_STEP).toLocaleString()} words this sitting.`,
      followUps: ["What's working in what I just wrote?", 'Where is this chapter heading?'],
    })
  }

  // Someone who keeps coming back (two chapters or more) but hasn't for a while before this one.
  const here = project.chapterOrder.indexOf(chapterId)
  const missing = Object.values(project.codex)
    .filter((e) => e.kind === 'character')
    .flatMap((e) => {
      const seen = (apps.byEntry[e.id] ?? []).map((ch) => project.chapterOrder.indexOf(ch)).filter((i) => i >= 0)
      const before = seen.filter((i) => i < here)
      // Here already, or written into a later chapter: not missing.
      if (seen.some((i) => i >= here) || before.length < 2) return []
      const last = Math.max(...before)
      if (here - last < ABSENT_FOR) return []
      const mentions = Object.values(apps.counts[e.id] ?? {}).reduce((a, b) => a + b, 0)
      return [{ entry: e, last, mentions }]
    })
    .sort((a, b) => b.mentions - a.mentions)
  if (missing[0]) {
    const { entry, last } = missing[0]
    out.push({
      kind: 'absent',
      text: `${entry.name} hasn't come up since chapter ${last + 1}.`,
      cardId: entry.id,
      followUps: [`Where could ${entry.name} come back in?`, `What has ${entry.name} been doing offstage?`],
    })
  }

  // A plot thread that ran earlier but hasn't for a while, and doesn't come back here or later.
  const quiet = quietThreads(project, chapterId)[0]
  if (quiet) {
    const { thread, last } = quiet
    out.push({
      kind: 'thread',
      text: `“${thread.name}” hasn't been picked up since chapter ${last + 1}.`,
      followUps: [`Where could “${thread.name}” come back in?`, `Is “${thread.name}” meant to rest this long?`],
    })
  }

  return out
}
