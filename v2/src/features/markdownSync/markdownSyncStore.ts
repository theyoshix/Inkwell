/**
 * Running the Markdown folder: after each save (and when Inkwell's window
 * comes back into focus, to notice edits made elsewhere), the folder is
 * brought up to date by the plan in syncPlan.ts. Chapters whose files were
 * changed in another editor wait for the writer: bring the file's text in (a
 * snapshot of Inkwell's is taken first), or keep Inkwell's (the file is
 * written over).
 */
import { create } from 'zustand'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { putChapterText, useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { markdownToChapter } from './markdown'
import { syncFolderFor } from './syncFolder'
import { MANIFEST, planSync, readManifest, type ChangedFile } from './syncPlan'

interface MarkdownSyncState {
  /** The Markdown folder dialog is open. */
  open: boolean
  /** Bringing the folder up to date. */
  syncing: boolean
  /** Why the last sync failed, if it did. */
  error?: string
  /** Files changed in another editor, waiting for the writer. */
  changed: ChangedFile[]
  /** Files Inkwell keeps there now. */
  files: number
  /** Where the folder is, to show. */
  where: string | null
  /** When it was last brought up to date (ms), if it has been. */
  lastSynced: number | null
  show: () => void
  close: () => void
}

/** The Markdown folder's state (MarkdownSyncDialog.tsx shows it). */
export const useMarkdownSyncStore = create<MarkdownSyncState>()((set) => ({
  open: false,
  syncing: false,
  changed: [],
  files: 0,
  where: null,
  lastSynced: null,
  show: () => {
    set({ open: true })
    void syncMarkdown()
  },
  close: () => set({ open: false }),
}))

/** Syncs run one after another; one waiting to run takes in every call made meanwhile. */
let queue: Promise<void> = Promise.resolve()
let waiting = false
/** Chapters to write over, gathered for the next run. */
const overwriting = new Set<Id>()

/**
 * Bring the Markdown folder up to date with the open project, if it has one
 * turned on. Calls made while one runs fold into a single run after it.
 * @param overwrite Chapters to write even though their files were changed outside.
 */
export function syncMarkdown(overwrite: Iterable<Id> = []): Promise<void> {
  for (const id of overwrite) overwriting.add(id)
  if (waiting) return queue
  waiting = true
  queue = queue.then(() => {
    waiting = false
    const ids = new Set(overwriting)
    overwriting.clear()
    return runSync(ids)
  })
  return queue
}

async function runSync(overwrite: ReadonlySet<Id>): Promise<void> {
  const { project, location } = useProjectStore.getState()
  if (!project.markdownSync || !location) {
    useMarkdownSyncStore.setState({ changed: [], files: 0, where: null, syncing: false, error: undefined })
    return
  }
  const folder = syncFolderFor(location)
  useMarkdownSyncStore.setState({ syncing: true, where: folder.where })
  try {
    const names = await folder.list()
    const manifest = readManifest(names.includes(MANIFEST) ? await folder.read(MANIFEST) : null)
    // Only Inkwell's own files are read; the rest just keep their names from being used.
    const present = new Map<string, string | null>()
    for (const name of names) {
      if (!name.toLowerCase().endsWith('.md')) continue
      present.set(name, manifest.files[name] ? await folder.read(name) : '')
    }
    const plan = planSync(project, manifest, present, overwrite)
    for (const { name, text } of plan.writes) await folder.write(name, text)
    for (const name of plan.removes) await folder.remove(name)
    const written = JSON.stringify(plan.manifest, null, 2)
    if (written !== JSON.stringify(manifest, null, 2) || !names.includes(MANIFEST)) await folder.write(MANIFEST, `${written}\n`)
    useMarkdownSyncStore.setState({ changed: plan.changed, files: Object.keys(plan.manifest.files).length, lastSynced: Date.now(), error: undefined })
  } catch (err) {
    useMarkdownSyncStore.setState({ error: `The Markdown folder couldn't be written: ${err instanceof Error ? err.message : String(err)}` })
  } finally {
    useMarkdownSyncStore.setState({ syncing: false })
  }
}

/** Turn the Markdown folder on or off for the open project (off leaves the files as they are). */
export async function setMarkdownSync(on: boolean): Promise<void> {
  const store = useProjectStore.getState()
  store.change(
    (p) => {
      if (!!p.markdownSync === on) return p
      if (on) return { ...p, markdownSync: true }
      const { markdownSync: _off, ...rest } = p
      return rest
    },
    { label: on ? 'turn on the Markdown folder' : 'turn off the Markdown folder' },
  )
  await store.saveNow()
  await syncMarkdown()
}

/**
 * Bring a file changed in another editor into its chapter: its text, and its
 * title, status and synopsis if the file says them. Inkwell's text is kept as
 * a snapshot first.
 */
export async function bringInMarkdown(chapterId: Id): Promise<void> {
  const file = useMarkdownSyncStore.getState().changed.find((c) => c.chapterId === chapterId)
  const chapter = useProjectStore.getState().project.chapters[chapterId]
  if (!file || !chapter) return
  const read = markdownToChapter(file.text, chapter.content)
  await useSnapshotStore.getState().take(chapterId, 'Before bringing in Markdown edits')
  putChapterText(chapterId, read.content)
  const details = {
    ...(read.title?.trim() && read.title.trim() !== chapter.title && { title: read.title.trim() }),
    ...(read.status && read.status !== chapter.status && { status: read.status }),
    ...(read.synopsis !== undefined && read.synopsis !== chapter.synopsis && { synopsis: read.synopsis }),
  }
  if (Object.keys(details).length) useProjectStore.getState().updateChapter(chapterId, details)
  useMarkdownSyncStore.setState((s) => ({ changed: s.changed.filter((c) => c.chapterId !== chapterId) }))
  await useProjectStore.getState().saveNow()
  await syncMarkdown()
}

/** Keep Inkwell's text for a chapter whose file was changed elsewhere: the file is written over. */
export async function keepInkwellText(chapterId: Id): Promise<void> {
  useMarkdownSyncStore.setState((s) => ({ changed: s.changed.filter((c) => c.chapterId !== chapterId) }))
  await syncMarkdown([chapterId])
}

/**
 * Keep the Markdown folder in step: after every save, when a project is opened
 * or saved somewhere new, and when the window comes back into focus.
 * @returns a function that stops it.
 */
export function startMarkdownSync(): () => void {
  const unsubscribe = useProjectStore.subscribe((s, prev) => {
    const due = !!s.project.markdownSync && (s.location !== prev.location || (s.saveState === 'saved' && prev.saveState !== 'saved'))
    if (due) void syncMarkdown()
    else if (!s.project.markdownSync && prev.project.markdownSync) void syncMarkdown()
  })
  const onFocus = () => {
    if (useProjectStore.getState().project.markdownSync) void syncMarkdown()
  }
  window.addEventListener('focus', onFocus)
  return () => {
    unsubscribe()
    window.removeEventListener('focus', onFocus)
  }
}
