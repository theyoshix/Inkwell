/**
 * The projects opened lately, newest first, for the welcome screen. Kept per
 * machine (localStorage `inkwell:recent`). An encrypted project is kept by
 * its folder only: no title or counts, which are sealed on disk.
 */
import type { Id } from '@/domain/types'
import type { WorkspaceView } from '@/features/project/workspaceStore'

/** A project or series opened lately. */
export interface RecentProject {
  /** The folder to open: the project's own, or the series' top folder. */
  location: string
  kind: 'project' | 'series'
  encrypted: boolean
  /** Null when encrypted (its folder name is shown instead). */
  title: string | null
  /** Words, chapters and books as last read; null when encrypted or not read yet. */
  words: number | null
  chapters: number | null
  books?: number
  /** When it was last opened (ISO). */
  lastOpened: string
  /** Where the writer left off: the view, and the chapter open in it. */
  view?: WorkspaceView
  chapterId?: Id
  /** That chapter's title, for the welcome screen ("where you left it, in …"). Never kept when encrypted. */
  chapterTitle?: string
  /** Days in a row with writing, as of `streakDay` (YYYY-MM-DD); never kept when encrypted. */
  streak?: number
  streakDay?: string
}

/** How many are kept. */
export const MAX_RECENT = 12

const VIEWS: WorkspaceView[] = ['canvas', 'ideas', 'outline', 'timeline', 'grid', 'write', 'layout', 'read']

/** Two locations name the same folder (slashes and a trailing slash aside; Windows paths ignore case). */
export function sameFolder(a: string, b: string): boolean {
  const norm = (p: string) => {
    const n = p.replace(/[\\/]+/g, '/').replace(/\/+$/, '')
    return /^[A-Za-z]:/.test(n) ? n.toLowerCase() : n
  }
  return norm(a) === norm(b)
}

/** An encrypted project's entry: nothing that's sealed on disk (title, counts, chapter, streak). */
function sealed(r: RecentProject): RecentProject {
  return { ...r, title: null, words: null, chapters: null, books: undefined, chapterTitle: undefined, streak: undefined, streakDay: undefined }
}

/**
 * Put a project at the top of the list (or update it there), keeping what
 * the update leaves out; the oldest go past `max`. An encrypted project never
 * keeps a title or counts.
 */
export function rememberProject(list: readonly RecentProject[], entry: Partial<RecentProject> & Pick<RecentProject, 'location'>, max = MAX_RECENT): RecentProject[] {
  const before = list.find((r) => sameFolder(r.location, entry.location))
  const merged: RecentProject = {
    kind: 'project',
    encrypted: false,
    title: null,
    words: null,
    chapters: null,
    lastOpened: new Date(0).toISOString(),
    ...before,
    ...entry,
  }
  const safe: RecentProject = merged.encrypted ? sealed(merged) : merged
  return [safe, ...list.filter((r) => r !== before)].slice(0, max)
}

/** Update a project in place, without moving it (counts read again, where the writer left off). */
export function updateRecent(list: readonly RecentProject[], location: string, patch: Partial<Omit<RecentProject, 'location'>>): RecentProject[] {
  return list.map((r) => {
    if (!sameFolder(r.location, location)) return r
    const next = { ...r, ...patch }
    return next.encrypted ? sealed(next) : next
  })
}

/** Take a project off the list (its folder is left alone). */
export const forgetProject = (list: readonly RecentProject[], location: string) => list.filter((r) => !sameFolder(r.location, location))

/** The saved list, skipping anything malformed. */
export function readRecents(v: unknown): RecentProject[] {
  if (!Array.isArray(v)) return []
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null)
  const out: RecentProject[] = []
  for (const item of v) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    if (typeof o.location !== 'string' || !o.location || typeof o.lastOpened !== 'string') continue
    if (out.some((r) => sameFolder(r.location, o.location as string))) continue
    const encrypted = o.encrypted === true
    out.push({
      location: o.location,
      kind: o.kind === 'series' ? 'series' : 'project',
      encrypted,
      title: !encrypted && typeof o.title === 'string' ? o.title : null,
      words: encrypted ? null : num(o.words),
      chapters: encrypted ? null : num(o.chapters),
      ...(!encrypted && num(o.books) !== null ? { books: num(o.books)! } : {}),
      lastOpened: o.lastOpened,
      ...(VIEWS.includes(o.view as WorkspaceView) ? { view: o.view as WorkspaceView } : {}),
      ...(typeof o.chapterId === 'string' ? { chapterId: o.chapterId } : {}),
      ...(!encrypted && typeof o.chapterTitle === 'string' ? { chapterTitle: o.chapterTitle } : {}),
      ...(!encrypted && num(o.streak) !== null && typeof o.streakDay === 'string' ? { streak: num(o.streak)!, streakDay: o.streakDay } : {}),
    })
  }
  return out.slice(0, MAX_RECENT)
}

/** "Today", "Yesterday", "3 days ago", or the date. */
export function openedAgo(iso: string, now: Date): string {
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return ''
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((day(now) - day(then)) / 86_400_000)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  return then.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: then.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
}
