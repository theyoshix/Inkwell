import { create } from 'zustand'
import { activeEncryption } from '@/features/encryption/keyring'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository, seriesDirOf, type FolderSummary } from '@/features/project/repository'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { localDay, streak } from '@/features/stats/stats'
import { isTauri } from '@/lib/platform/env'
import { forgetProject, readRecents, rememberProject, sameFolder, updateRecent, type RecentProject } from './recentProjects'

const KEY = 'inkwell:recent'

interface LibraryState {
  /** The welcome screen is showing (at every launch, and from File → Project library…). */
  showing: boolean
  /** Projects opened lately, newest first. */
  recents: RecentProject[]
  /** Recent folders that are gone (moved or deleted), by location. */
  missing: string[]
  /** Where new projects go (Documents/Inkwell), once known. */
  projectsFolder: string | null
  /** Projects in that folder that aren't among the recent ones. */
  found: FolderSummary[]
  /** Reading the folders. */
  loading: boolean
  /** The first-run steps were finished or skipped on this machine. */
  welcomed: boolean
  /** Help → Welcome tour asked for the steps again, projects or not. */
  touring: boolean
}

const WELCOMED_KEY = 'inkwell:welcomed'

function readWelcomed(): boolean {
  try {
    return localStorage.getItem(WELCOMED_KEY) === '1'
  } catch {
    return false
  }
}

/** The first run is over (finished or skipped): the welcome screen greets from now on, and doesn't walk through setup again. */
export function finishFirstRun(): void {
  useLibraryStore.setState({ welcomed: true, touring: false })
  try {
    localStorage.setItem(WELCOMED_KEY, '1')
  } catch {
    // storage unavailable: done for this session
  }
}

/** Walk through the first-run steps again (Help → Welcome tour), on the welcome screen, even with projects in the list. */
export function replayFirstRun(): void {
  useLibraryStore.setState({ touring: true, showing: true })
}

/** Whether the welcome screen shows the first-run steps: asked for again, or a first launch with nothing opened yet. */
export function inFirstRun(s: { welcomed: boolean; touring: boolean; recents: readonly unknown[] }): boolean {
  return s.touring || (!s.welcomed && s.recents.length === 0)
}

function load(): RecentProject[] {
  try {
    return readRecents(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}

function setRecents(recents: RecentProject[]) {
  useLibraryStore.setState({ recents })
  try {
    localStorage.setItem(KEY, JSON.stringify(recents))
  } catch {
    // storage unavailable: the list still shows this session
  }
}

/** The welcome screen and project library. Shown by WelcomeScreen.tsx. */
export const useLibraryStore = create<LibraryState>()(() => ({ showing: true, recents: load(), missing: [], projectsFolder: null, found: [], loading: false, welcomed: readWelcomed(), touring: false }))

/** The folder the open project is kept under in the list: its own, or its series' top folder. */
function libraryLocation(): string | null {
  const { location, project } = useProjectStore.getState()
  if (!location) return null
  // The browser preview keeps one project (or series) in its storage.
  if (!isTauri) return 'localStorage'
  return project.series ? seriesDirOf(location) : location
}

/** Whether the open project (or its series) is encrypted. */
function openIsEncrypted(): boolean {
  const { project } = useProjectStore.getState()
  const active = activeEncryption()
  return !!active && (active.projectId === project.id || (!!project.series && project.series.id === active.seriesId))
}

/** What the list says about the open project now. */
function describeOpen(): Omit<RecentProject, 'location' | 'lastOpened'> {
  const { project } = useProjectStore.getState()
  const encrypted = openIsEncrypted()
  if (project.series) return { kind: 'series', encrypted, title: project.series.title, words: null, chapters: null, books: project.series.books.length }
  const words = project.chapterOrder.reduce((n, id) => n + (project.chapters[id]?.wordCount ?? 0), 0)
  const today = localDay()
  return { kind: 'project', encrypted, title: project.title, words, chapters: project.chapterOrder.length, ...whereLeft(), streak: streak(project.writingLog, today, project.goals?.dailyWords), streakDay: today }
}

/** The open chapter's title, for "where you left it, in …". */
function whereLeft(): Pick<RecentProject, 'chapterTitle'> {
  const id = useWorkspaceStore.getState().activeChapterId
  const title = id ? useProjectStore.getState().project.chapters[id]?.title : undefined
  return { chapterTitle: title || undefined }
}

/** Show the welcome screen, reading the recent folders and Documents/Inkwell again. */
export async function showLibrary(): Promise<void> {
  useLibraryStore.setState({ showing: true })
  await refreshLibrary()
}

/** Hide the welcome screen (back to the open project, or the sample story). */
export const hideLibrary = () => useLibraryStore.setState({ showing: false, touring: false })

/** Read every recent folder again (gone? counts?) and list the projects in Documents/Inkwell. */
export async function refreshLibrary(): Promise<void> {
  useLibraryStore.setState({ loading: true })
  try {
    const missing: string[] = []
    let recents = useLibraryStore.getState().recents
    for (const r of recents) {
      const summary = await projectRepository.describeFolder(r.location).catch(() => null)
      if (!summary) {
        missing.push(r.location)
        continue
      }
      recents = updateRecent(recents, r.location, { kind: summary.kind, encrypted: summary.encrypted, title: summary.title ?? r.title, words: summary.words, chapters: summary.chapters, books: summary.books })
    }
    setRecents(recents)
    const projectsFolder = await projectRepository.defaultProjectsFolder().catch(() => null)
    const inFolder = projectsFolder ? await projectRepository.listProjectsIn(projectsFolder).catch(() => []) : []
    const found = inFolder.filter((f) => !recents.some((r) => sameFolder(r.location, f.location)))
    useLibraryStore.setState({ missing, projectsFolder, found })
  } finally {
    useLibraryStore.setState({ loading: false })
  }
}

/**
 * Open a project from the library, back where the writer left off (the view,
 * and the chapter open in it).
 * @returns false if they cancelled unlocking it.
 */
export async function openFromLibrary(location: string): Promise<boolean> {
  const left = useLibraryStore.getState().recents.find((r) => sameFolder(r.location, location))
  if (!(await useProjectStore.getState().openFolder(location))) return false
  const { project } = useProjectStore.getState()
  const ws = useWorkspaceStore.getState()
  if (left?.chapterId && project.chapters[left.chapterId]) useWorkspaceStore.setState({ activeChapterId: left.chapterId })
  else useWorkspaceStore.setState({ activeChapterId: null })
  if (left?.view && (left.view !== 'write' || useWorkspaceStore.getState().activeChapterId)) useWorkspaceStore.setState({ view: left.view })
  else ws.showCanvas()
  hideLibrary()
  return true
}

/** Take a project off the recent list (its folder stays as it is). */
export function forgetRecent(location: string): void {
  setRecents(forgetProject(useLibraryStore.getState().recents, location))
  useLibraryStore.setState((s) => ({ missing: s.missing.filter((m) => !sameFolder(m, location)) }))
  void refreshLibrary()
}

/**
 * Keep the list current: a project opened or created goes to the top (and
 * the welcome screen steps aside); its title follows saves; where the writer
 * is follows the view and chapter. Call once at startup.
 * @returns a function that stops it (tests).
 */
export function startRecentTracking(): () => void {
  const stopProject = useProjectStore.subscribe((state, prev) => {
    const switched = state.location !== prev.location || state.project.id !== prev.project.id
    if (switched) {
      // Anything else opened (a project, an import, a new one): the welcome screen steps aside.
      if (useLibraryStore.getState().showing) hideLibrary()
      const where = libraryLocation()
      if (where) setRecents(rememberProject(useLibraryStore.getState().recents, { location: where, ...describeOpen(), lastOpened: new Date().toISOString() }))
      return
    }
    if (state.saveState === 'saved' && prev.saveState !== 'saved') {
      const where = libraryLocation()
      if (!where) return
      const { kind, encrypted, title, books } = describeOpen()
      const patch = kind === 'project' ? describeOpen() : { kind, encrypted, title, books }
      setRecents(updateRecent(useLibraryStore.getState().recents, where, patch))
    }
  })
  const stopWorkspace = useWorkspaceStore.subscribe((state, prev) => {
    if (state.view === prev.view && state.activeChapterId === prev.activeChapterId) return
    const where = libraryLocation()
    if (!where) return
    setRecents(updateRecent(useLibraryStore.getState().recents, where, { view: state.view, chapterId: state.activeChapterId ?? undefined, ...whereLeft() }))
  })
  return () => {
    stopProject()
    stopWorkspace()
  }
}
