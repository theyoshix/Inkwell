import type { JSONContent } from '@tiptap/react'
import { create } from 'zustand'
import type { Chapter, Id, Snapshot } from '@/domain/types'
import { newId } from '@/domain/types'
import { editorBridge } from '@/features/editor/editorBridge'
import { useProjectStore } from '@/features/project/projectStore'
import { projectRepository } from '@/features/project/repository'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { countWords, docToText } from '@/lib/text/words'
import { currentSession, firstChangeThisSitting, keepRecentSessions, startSession } from './sessions'

/**
 * Chapter snapshots: saved versions of a chapter's text that can be restored.
 *
 * Snapshots are loaded per chapter on demand and written straight to
 * `snapshots/<chapterId>.json` on every change (they're not part of the
 * autosaved project). A project with no folder yet keeps them in memory only.
 */
interface SnapshotState {
  /** Loaded snapshots by chapter id, newest first. */
  byChapter: Record<Id, Snapshot[]>
  /** Last storage error, shown in the panel. */
  error?: string
  /** Chapter whose snapshot panel is open, or null. */
  panelChapterId: Id | null

  openPanel: (chapterId: Id) => void
  closePanel: () => void

  /** Load a chapter's snapshots (no-op if already loaded). */
  load: (chapterId: Id) => Promise<void>
  /** Save the chapter's current text as a snapshot. */
  take: (chapterId: Id, label: string) => Promise<Snapshot | null>
  /**
   * Put a snapshot's text back into its chapter. The current text is
   * snapshotted first ("Before restoring …"), so a restore is never destructive.
   */
  restore: (snapshot: Snapshot) => Promise<void>
  remove: (snapshot: Snapshot) => Promise<void>
  /**
   * Keep how a chapter stood before this sitting first changed it, as a
   * session snapshot (once per chapter per sitting; older ones are pruned).
   */
  captureSessionStart: (before: Pick<Chapter, 'id' | 'title' | 'content' | 'wordCount'>) => Promise<void>
}

/** Write one chapter's snapshots if the project has a folder. */
async function persist(chapterId: Id, list: Snapshot[]) {
  const location = useProjectStore.getState().location
  if (!location) return
  // Stored oldest first, which reads naturally in the JSON file.
  await projectRepository.saveSnapshots(location, chapterId, [...list].reverse())
}

/**
 * Replace a chapter's text: through the editor when it's open there (so Ctrl+Z
 * undoes it and it shows at once), else in the project. Take a snapshot first
 * when the old text should be kept.
 */
export function putChapterText(chapterId: Id, content: JSONContent): void {
  const ws = useWorkspaceStore.getState()
  const editor = ws.view === 'write' && ws.activeChapterId === chapterId ? editorBridge.get() : null
  if (editor) editor.commands.setContent(content, { emitUpdate: true })
  else useProjectStore.getState().updateChapter(chapterId, { content: structuredClone(content), wordCount: countWords(docToText(content)) })
}

/** Saved chapter versions, per chapter. */
export const useSnapshotStore = create<SnapshotState>()((set, get) => {
  const update = async (chapterId: Id, list: Snapshot[]) => {
    set((s) => ({ byChapter: { ...s.byChapter, [chapterId]: list } }))
    try {
      await persist(chapterId, list)
      set({ error: undefined })
    } catch (err) {
      set({ error: `Couldn't save snapshots: ${String(err)}` })
    }
  }

  return {
    byChapter: {},
    panelChapterId: null,

    openPanel: (panelChapterId) => {
      set({ panelChapterId })
      void get().load(panelChapterId)
    },
    closePanel: () => set({ panelChapterId: null }),

    async load(chapterId) {
      if (get().byChapter[chapterId]) return
      const location = useProjectStore.getState().location
      try {
        const stored = location ? await projectRepository.loadSnapshots(location, chapterId) : []
        set((s) => ({ byChapter: { ...s.byChapter, [chapterId]: [...stored].reverse() }, error: undefined }))
      } catch (err) {
        set((s) => ({ byChapter: { ...s.byChapter, [chapterId]: [] }, error: `Couldn't read snapshots: ${String(err)}` }))
      }
    },

    async take(chapterId, label) {
      await get().load(chapterId)
      const chapter = useProjectStore.getState().project.chapters[chapterId]
      if (!chapter) return null
      const snapshot: Snapshot = {
        id: newId('snap'),
        chapterId,
        takenAt: new Date().toISOString(),
        label: label.trim() || 'Snapshot',
        title: chapter.title,
        content: structuredClone(chapter.content),
        wordCount: chapter.wordCount,
      }
      await update(chapterId, [snapshot, ...(get().byChapter[chapterId] ?? [])])
      return snapshot
    },

    async restore(snapshot) {
      const { chapterId } = snapshot
      await get().take(chapterId, `Before restoring "${snapshot.label}"`)
      putChapterText(chapterId, snapshot.content)
    },

    async remove(snapshot) {
      const list = (get().byChapter[snapshot.chapterId] ?? []).filter((s) => s.id !== snapshot.id)
      await update(snapshot.chapterId, list)
    },

    async captureSessionStart(before) {
      const session = currentSession()
      await get().load(before.id)
      const list = get().byChapter[before.id] ?? []
      if (list.some((s) => s.session === session)) return
      const snapshot: Snapshot = {
        id: newId('snap'),
        chapterId: before.id,
        takenAt: new Date().toISOString(),
        label: 'Start of a sitting',
        title: before.title,
        content: structuredClone(before.content),
        wordCount: before.wordCount,
        session,
      }
      await update(before.id, keepRecentSessions([snapshot, ...list]))
    },
  }
})


useProjectStore.subscribe((s, prev) => {
  // Snapshots belong to one project: forget them when another project opens.
  if (s.project.id !== prev.project.id) {
    useSnapshotStore.setState({ byChapter: {}, error: undefined, panelChapterId: null })
    startSession()
    return
  }
  // A chapter's text changed for the first time this sitting: keep how it stood before.
  if (s.project.chapters !== prev.project.chapters) {
    for (const [id, chapter] of Object.entries(s.project.chapters)) {
      const before = prev.project.chapters[id]
      if (!before || before.content === chapter.content || !firstChangeThisSitting(id)) continue
      void useSnapshotStore.getState().captureSessionStart(before)
    }
  }
  // The project just got a folder ("Save as…"): write snapshots taken while it had none.
  if (s.location && !prev.location) {
    for (const [chapterId, list] of Object.entries(useSnapshotStore.getState().byChapter)) {
      if (list.length) void persist(chapterId, list).catch(() => {})
    }
  }
})
