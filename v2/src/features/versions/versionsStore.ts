/**
 * The book's tagged versions, as the Versions dialog uses them: tag the book
 * as it is now, rename or delete a version, bring back one chapter's text
 * from it, or restore the whole book to it (one undo step).
 */
import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { fromBackup } from '@/features/project/backups'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import { putChapterText, useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { byNewest, newVersion, versionNameProblem, type VersionTag } from './versions'

interface VersionsState {
  /** The Versions dialog is open. */
  open: boolean
  /** The book's versions, newest first; null until read. */
  versions: VersionTag[] | null
  /** Why reading or writing them failed, if it did. */
  error?: string
  show: () => void
  close: () => void
}

/** The tagged versions of the open book (VersionsDialog.tsx shows them). */
export const useVersionsStore = create<VersionsState>()((set) => ({
  open: false,
  versions: null,
  show: () => {
    set({ open: true })
    void loadVersions()
  },
  close: () => set({ open: false }),
}))

/** Where the open book is kept; versions need a folder. */
function folder(): string {
  const location = useProjectStore.getState().location
  if (!location) throw new Error('Save the book in a folder first (File → Save as…).')
  return location
}

/** Read the open book's versions. */
export async function loadVersions(): Promise<void> {
  const location = useProjectStore.getState().location
  if (!location) {
    useVersionsStore.setState({ versions: [], error: undefined })
    return
  }
  try {
    const versions = (await projectRepository.listVersions(location)).sort(byNewest)
    useVersionsStore.setState({ versions, error: undefined })
  } catch (err) {
    useVersionsStore.setState({ versions: [], error: `Couldn’t read the versions: ${String(err)}` })
  }
}

const list = () => useVersionsStore.getState().versions ?? []

/**
 * Tag the book as it is now.
 * @throws When the name can't be used or the version can't be written.
 */
export async function tagVersion(name: string): Promise<VersionTag> {
  const location = folder()
  const problem = versionNameProblem(name, list())
  if (problem) throw new Error(problem)
  const version = newVersion(name, useProjectStore.getState().project)
  await projectRepository.writeVersion(location, version)
  useVersionsStore.setState({ versions: [version, ...list()].sort(byNewest) })
  return version
}

/**
 * Rename a version.
 * @throws When the name can't be used or the version can't be written.
 */
export async function renameVersion(id: Id, name: string): Promise<void> {
  const location = folder()
  const version = list().find((v) => v.id === id)
  if (!version) return
  const problem = versionNameProblem(name, list(), id)
  if (problem) throw new Error(problem)
  const renamed = { ...version, name: name.trim() }
  await projectRepository.writeVersion(location, renamed)
  useVersionsStore.setState({ versions: list().map((v) => (v.id === id ? renamed : v)) })
}

/** Delete a version for good. */
export async function deleteVersion(id: Id): Promise<void> {
  await projectRepository.removeVersion(folder(), id)
  useVersionsStore.setState({ versions: list().filter((v) => v.id !== id) })
}

/**
 * Put the book back as it was in a version: its chapters, codex, canvas and
 * the rest, as one undo step. Pictures, the word log and the dictionary stay
 * as they are now (as when restoring a backup).
 */
export function restoreVersion(id: Id): void {
  const version = list().find((v) => v.id === id)
  if (!version) return
  useProjectStore.getState().change((p) => fromBackup(version.project, p), { label: `restore “${version.name}”` })
}

/**
 * Bring back one chapter's text (and title) from a version, keeping a
 * snapshot of how it is now first.
 */
export async function restoreChapterFrom(id: Id, chapterId: Id): Promise<void> {
  const version = list().find((v) => v.id === id)
  const then = version?.project.chapters[chapterId]
  if (!version || !then || !useProjectStore.getState().project.chapters[chapterId]) return
  await useSnapshotStore.getState().take(chapterId, `Before bringing back “${version.name}”`)
  putChapterText(chapterId, then.content)
  if (useProjectStore.getState().project.chapters[chapterId].title !== then.title) useProjectStore.getState().updateChapter(chapterId, { title: then.title })
}
