/**
 * The timeline model: chapters in story order (by `storyDay`), and for each
 * codex entry, how often it's mentioned in each chapter. Pure, so the view
 * stays thin and this stays tested.
 */
import type { JSONContent } from '@tiptap/react'
import type { CodexEntry, CodexKind, Id, PlotThread, Project, RegionColor } from '@/domain/types'
import { chapterPovs, sceneEyes } from '@/features/pov/pov'
import { chapterScenes } from '@/features/scenes/scenes'
import { threadList, threadPresence } from '@/features/threads/threads'
import { mentionCount } from '@/lib/text/mentions'
import { docToText } from '@/lib/text/words'

/** One chapter as a timeline column. */
export interface TimelineColumn {
  chapterId: Id
  title: string
  /** Position in the manuscript, from 1. */
  number: number
  storyDay?: number
  storyTime?: string
  /** Story time since the previous placed column, when both are placed and it's more than 0. */
  gapBefore?: number
  /**
   * Told out of order: an earlier chapter of the manuscript happens later in
   * the story (a flashback, or a prologue set in the past).
   */
  flashback: boolean
}

/** One codex entry (or plot thread) as a lane: mentions per chapter. */
export interface TimelineLane {
  /** The codex entry's id, or the thread's. */
  entryId: Id
  name: string
  kind: CodexKind | 'thread'
  /** A thread's color (its region tint). */
  color?: RegionColor
  /** Mentions per chapter id; chapters with none are absent. */
  mentions: Record<Id, number>
  /** Chapters it appears in. */
  chapterCount: number
  /**
   * In chapters with more than one scene: how many scenes there are, and which
   * (numbers from 1) mention it.
   */
  scenes: Record<Id, { of: number; in: number[] }>
  /** On a plot thread's lane: what the plot grid plans for it, by chapter. */
  notes?: Record<Id, string>
}

/** What the timeline view draws. */
export interface Timeline {
  /** Chapters with a story day, in story order (ties keep manuscript order). */
  placed: TimelineColumn[]
  /** Chapters without one, in manuscript order. */
  unplaced: TimelineColumn[]
  /** Entries mentioned at least once, most widespread first. */
  lanes: TimelineLane[]
  /** Entries of the chosen kinds that are never mentioned. */
  unmentioned: number
}

/** Which lanes to show: codex entries of a kind (or all), or plot threads. */
export type LaneFilter = CodexKind | 'all' | 'threads'

const textCache = new WeakMap<JSONContent, string>()
/** A chapter's plain text, computed once per version of its content. */
function chapterText(content: JSONContent): string {
  let text = textCache.get(content)
  if (text === undefined) {
    text = docToText(content)
    textCache.set(content, text)
  }
  return text
}

/** Build the timeline for `project`, with lanes for entries of `filter` kind. */
export function buildTimeline(project: Project, filter: LaneFilter = 'character'): Timeline {
  const columns: TimelineColumn[] = project.chapterOrder
    .map((id, i) => ({ chapter: project.chapters[id], i }))
    .filter(({ chapter }) => chapter)
    .map(({ chapter, i }) => ({
      chapterId: chapter.id,
      title: chapter.title,
      number: i + 1,
      storyDay: Number.isFinite(chapter.storyDay) ? chapter.storyDay : undefined,
      storyTime: chapter.storyTime?.trim() || undefined,
      flashback: false,
    }))

  // Stable sort keeps manuscript order for chapters on the same day.
  const placed = columns.filter((c) => c.storyDay !== undefined).sort((a, b) => a.storyDay! - b.storyDay!)
  const unplaced = columns.filter((c) => c.storyDay === undefined)

  placed.forEach((c, i) => {
    const prev = placed[i - 1]
    if (prev && c.storyDay! > prev.storyDay!) c.gapBefore = c.storyDay! - prev.storyDay!
    // Flashback: some chapter earlier in the manuscript happens later in the story.
    c.flashback = placed.some((o) => o.number < c.number && o.storyDay! > c.storyDay!)
  })

  if (filter === 'threads') {
    const lanes = threadList(project).map((t) => threadLane(t, project))
    return { placed, unplaced, lanes: lanes.filter((l) => l.chapterCount), unmentioned: lanes.filter((l) => !l.chapterCount).length }
  }
  const entries = Object.values(project.codex).filter((e) => filter === 'all' || e.kind === filter)
  const lanes: TimelineLane[] = []
  let unmentioned = 0
  for (const entry of entries) {
    const lane = laneFor(entry, project, columns)
    if (lane.chapterCount) lanes.push(lane)
    else unmentioned++
  }
  lanes.sort((a, b) => b.chapterCount - a.chapterCount || a.name.localeCompare(b.name))
  return { placed, unplaced, lanes, unmentioned }
}

/** A plot thread as a lane: the chapters (and scenes) it's tagged on. */
function threadLane(thread: PlotThread, project: Project): TimelineLane {
  const mentions: Record<Id, number> = {}
  const scenes: TimelineLane['scenes'] = {}
  const notes: Record<Id, string> = {}
  for (const [chapterId, p] of Object.entries(threadPresence(project, thread.id))) {
    const note = project.chapters[chapterId].plotNotes?.[thread.id]?.trim()
    if (note) notes[chapterId] = note
    const inScenes = p.whole ? Array.from({ length: p.of }, (_, i) => i + 1) : p.scenes
    mentions[chapterId] = Math.max(1, inScenes.length)
    if (p.of > 1) scenes[chapterId] = { of: p.of, in: inScenes }
  }
  return { entryId: thread.id, name: thread.name, kind: 'thread', color: thread.color, mentions, chapterCount: Object.keys(mentions).length, scenes, notes }
}

function laneFor(entry: CodexEntry, project: Project, columns: TimelineColumn[]): TimelineLane {
  const mentions: Record<Id, number> = {}
  const scenes: TimelineLane['scenes'] = {}
  const names = [entry.name, ...entry.aliases]
  for (const c of columns) {
    const chapter = project.chapters[c.chapterId]
    // Whoever it's seen through is there even if never named.
    const eyes = chapterPovs(chapter, project.codex).some((e) => e.id === entry.id)
    const n = Math.max(mentionCount(names, chapterText(chapter.content)), eyes ? 1 : 0)
    if (!n) continue
    mentions[c.chapterId] = n
    const parts = chapterScenes(chapter)
    if (parts.length > 1) scenes[c.chapterId] = { of: parts.length, in: parts.filter((s) => mentionCount(names, s.text) > 0 || (eyes && sceneEyes(chapter, project.codex, s.key)?.id === entry.id)).map((s) => s.number) }
  }
  return { entryId: entry.id, name: entry.name, kind: entry.kind, mentions, chapterCount: Object.keys(mentions).length, scenes }
}

/**
 * Parse a story day typed by the writer: any number, including negative and
 * decimal ("-40", "2.5"). Empty or invalid means "not placed".
 */
export function parseStoryDay(text: string): number | undefined {
  let t = text.trim().replace(/\s/g, '').replace('−', '-')
  if (!t) return undefined
  // "1,250" is a thousands separator; a lone "2,5" is a decimal comma.
  t = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replaceAll(',', '') : t.replace(',', '.')
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}

/** "Day 3", "Day 2.5", "Day −40", for display. */
export function dayLabel(day: number): string {
  const n = Number.isInteger(day) ? String(day) : String(Math.round(day * 100) / 100)
  return `Day ${n.replace('-', '−')}`
}
