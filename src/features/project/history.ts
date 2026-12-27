/**
 * Undo and redo for the project (everything but the prose, which the editor
 * undoes itself). Each step keeps the project as it was before the change;
 * projects are updated immutably, so a step shares almost everything with its
 * neighbours and costs little.
 *
 * What makes one step:
 * - everything a single action does at once (a new card's entry and its place
 *   on the canvas), because changes in the same tick join the open step;
 * - typing in one field: changes with the same `key` within MERGE_MS join;
 * - a new card and the name you then give it: the canvas marks the step to
 *   carry on (`carryOn`), and the next change joins it whenever it comes.
 *
 * What undo never touches: chapter prose, its pictures and word counts (the
 * editor's own undo owns them, and rolling them back would lose typing), today's word log,
 * the spelling dictionary, and the companion's memories. Passages in the
 * cuttings drawer come back if they were deleted, but are never taken away.
 */
import { mergeCuttings } from '@/features/cuttings/cuttings'
import { picturesOf } from '@/domain/pictures'
import type { Project } from '@/domain/types'

/** One undoable change: the project before it, and what to call it ("Undo delete chapter"). */
export interface Step {
  project: Project
  label: string
  /** Changes with the same key close together join one step (typing in one field). */
  key?: string
  /** When it was last added to (ms). */
  at: number
  /** The next change joins this step whatever its key or timing (a new card, then its name). */
  carryOn?: boolean
}

/** The undo and redo stacks, most recent last. */
export interface History {
  past: Step[]
  future: Step[]
}

/** Steps kept. */
export const HISTORY_LIMIT = 100
/** Same-key changes this close together are one step. */
export const MERGE_MS = 1500

/** An empty history (a project just opened). */
export const emptyHistory = (): History => ({ past: [], future: [] })

/**
 * Record a change. `before` is the project before it; `sameTick` says this
 * change comes in the same synchronous action as the last one recorded.
 */
export function record(h: History, before: Project, label: string, opts: { key?: string; now: number; sameTick: boolean }): History {
  const last = h.past.at(-1)
  const joins = !!last && (opts.sameTick || last.carryOn || (!!opts.key && last.key === opts.key && opts.now - last.at < MERGE_MS))
  if (joins && last) {
    // The step keeps the project from before its first change; it just gets later and stops carrying on.
    const merged: Step = { ...last, at: opts.now, key: opts.key ?? last.key, carryOn: opts.sameTick ? last.carryOn : false }
    return { past: [...h.past.slice(0, -1), merged], future: [] }
  }
  const step: Step = { project: before, label, key: opts.key, at: opts.now }
  return { past: [...h.past, step].slice(-HISTORY_LIMIT), future: [] }
}

/** Let the next change join the latest step (see `carryOn`). */
export function carryOn(h: History): History {
  const last = h.past.at(-1)
  return last ? { ...h, past: [...h.past.slice(0, -1), { ...last, carryOn: true }] } : h
}

/**
 * `target` with what undo never touches taken from `live`: chapter prose and
 * word counts (for chapters in both), today's word log, the dictionary, and
 * the companion's memories and kept chat (forgotten stays forgotten). A
 * chapter that has writing but isn't in `target` (undoing "add chapter" after
 * writing in it) stays, where it is in the order: undo never takes prose away,
 * nor a passage from the cuttings. What was decided about an editor's changes
 * goes with the prose, so it stays too.
 */
export function keepLive(target: Project, live: Project): Project {
  const chapters: Project['chapters'] = Object.fromEntries(
    Object.entries(target.chapters).map(([id, ch]) => {
      const now = live.chapters[id]
      return [id, now ? { ...ch, content: now.content, wordCount: now.wordCount } : ch]
    }),
  )
  const chapterOrder = [...target.chapterOrder]
  live.chapterOrder.forEach((id, i) => {
    const ch = live.chapters[id]
    if (target.chapters[id] || !ch || ch.wordCount <= 0) return
    const at = Math.min(i, chapterOrder.length)
    // It goes with the chapter before it: the part it was in may not be there any more, or not here.
    const { part: _was, ...rest } = ch
    const part = chapters[chapterOrder[at - 1]]?.part
    chapters[id] = part ? { ...rest, part } : rest
    chapterOrder.splice(at, 0, id)
  })
  const images = { ...target.images, ...picturesOf(live.images) }
  return { ...target, chapters, chapterOrder, ...((target.images || live.images) && { images }), writingLog: live.writingLog, dictionary: live.dictionary, memories: live.memories, keepChat: live.keepChat, editorEdits: live.editorEdits, bookRead: live.bookRead, cuttings: mergeCuttings(target.cuttings, live.cuttings) }
}

/** End a step's carry-on without adding to it (a new card kept as it was made). */
export function settle(h: History): History {
  const last = h.past.at(-1)
  return last?.carryOn ? { ...h, past: [...h.past.slice(0, -1), { ...last, carryOn: false }] } : h
}

/** Step back: the project to show, and the history after. Null when there's nothing to undo. */
export function undo(h: History, live: Project): { project: Project; history: History; label: string } | null {
  const step = h.past.at(-1)
  if (!step) return null
  return {
    project: keepLive(step.project, live),
    history: { past: h.past.slice(0, -1), future: [...h.future, { ...step, project: live, carryOn: false }] },
    label: step.label,
  }
}

/** Step forward again. Null when there's nothing to redo. */
export function redo(h: History, live: Project): { project: Project; history: History; label: string } | null {
  const step = h.future.at(-1)
  if (!step) return null
  return {
    // Cutting a passage clears what could be redone, so the project redone has every cutting there is.
    project: { ...keepLive(step.project, live), cuttings: step.project.cuttings },
    history: { past: [...h.past, { ...step, project: live, carryOn: false }], future: h.future.slice(0, -1) },
    label: step.label,
  }
}
