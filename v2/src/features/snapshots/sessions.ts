/**
 * Sittings (sessions) and what changed in them. The first time a sitting
 * changes a chapter, the chapter as it stood is kept as a session snapshot
 * (see `captureSessionStart` in snapshotStore). Comparing those gives "what
 * changed this sitting" and "what the last sitting changed", per chapter.
 * A sitting starts when the app opens a project.
 */
import type { JSONContent } from '@tiptap/react'
import type { Id, Snapshot } from '@/domain/types'
import { newId } from '@/domain/types'

let session = newId('sit')
// Chapters this sitting has already changed (and kept a start snapshot for).
let touched = new Set<Id>()

/** This sitting's id. */
export const currentSession = () => session

/** Start a new sitting (another project was opened). */
export function startSession(): void {
  session = newId('sit')
  touched = new Set()
}

/** Note that this sitting changed a chapter; true the first time for that chapter. */
export function firstChangeThisSitting(chapterId: Id): boolean {
  if (touched.has(chapterId)) return false
  touched.add(chapterId)
  return true
}

/** Session snapshots kept per chapter; older ones are dropped. */
export const SESSIONS_KEPT = 5

/** A chapter's snapshots (newest first) with only the newest `SESSIONS_KEPT` session snapshots kept. */
export function keepRecentSessions(list: Snapshot[]): Snapshot[] {
  let seen = 0
  return list.filter((s) => !s.session || ++seen <= SESSIONS_KEPT)
}

/** Which sitting to look at. */
export type SittingView = 'this' | 'last'

/** Two versions of a chapter to compare, and when the earlier one was kept. */
export interface SittingChange {
  before: JSONContent
  after: JSONContent
  /** When the sitting being looked at began changing this chapter (ISO). */
  since: string
}

/**
 * What to compare for one chapter (snapshots newest first, `now` its text).
 * This sitting: where it stood when this sitting first changed it, against
 * now. The last sitting: the newest earlier sitting's start, against where
 * this sitting began (or now, if this sitting hasn't touched it). Nothing
 * when there's no such sitting.
 */
export function sittingChange(list: Snapshot[], now: JSONContent, view: SittingView, current = currentSession()): SittingChange | undefined {
  const here = list.find((s) => s.session === current)
  if (view === 'this') return here ? { before: here.content, after: now, since: here.takenAt } : undefined
  const last = list.find((s) => s.session && s.session !== current)
  return last ? { before: last.content, after: here?.content ?? now, since: last.takenAt } : undefined
}
