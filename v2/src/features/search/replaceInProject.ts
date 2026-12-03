import type { Id } from '@/domain/types'
import { editorBridge } from '@/features/editor/editorBridge'
import { findMatches, type FindOptions } from '@/features/editor/find/findExtension'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useSnapshotStore } from '@/features/snapshots/snapshotStore'
import { chapterDoc, replaceInDoc } from './searchProject'

/** What a project-wide replace changed. */
export interface ReplaceSummary {
  chapters: number
  replaced: number
}

/**
 * Replace every match in every chapter. Codex entries are left alone.
 *
 * Each affected chapter is snapshotted first ("Before replacing …"), so the
 * change can be undone per chapter from its snapshots. The chapter open in the
 * editor is changed through the editor, so Ctrl+Z also undoes it there.
 */
export async function replaceInProject(options: FindOptions, replacement: string): Promise<ReplaceSummary> {
  const { project } = useProjectStore.getState()
  return replaceInChapters(project.chapterOrder, options, replacement, `Before replacing "${options.query}" with "${replacement}"`)
}

/**
 * Replace every match in the given chapters (the ones without a match are
 * skipped), snapshotting each changed chapter first under `label`. The chapter
 * open in the editor is changed through the editor, so Ctrl+Z also undoes it
 * there. Shared by project replace and renaming a codex entry everywhere.
 */
export async function replaceInChapters(ids: readonly Id[], options: FindOptions, replacement: string, label: string): Promise<ReplaceSummary> {
  const { project, updateChapter } = useProjectStore.getState()
  const affected: Id[] = ids.filter((id) => {
    const doc = project.chapters[id] && chapterDoc(project.chapters[id].content)
    return doc && findMatches(doc, options).length > 0
  })
  if (!affected.length) return { chapters: 0, replaced: 0 }

  for (const id of affected) await useSnapshotStore.getState().take(id, label)

  const ws = useWorkspaceStore.getState()
  const openId = ws.view === 'write' ? ws.activeChapterId : null
  const editor = editorBridge.get()
  let replaced = 0

  for (const id of affected) {
    if (id === openId && editor) {
      const matches = findMatches(editor.state.doc, options)
      const tr = editor.state.tr
      for (const m of [...matches].reverse()) tr.insertText(replacement, m.from, m.to)
      editor.view.dispatch(tr) // onUpdate writes it back to the project
      replaced += matches.length
      continue
    }
    // Re-read: the snapshots above were async.
    const chapter = useProjectStore.getState().project.chapters[id]
    const doc = chapter && chapterDoc(chapter.content)
    const result = doc && replaceInDoc(doc, options, replacement)
    if (!result) continue
    updateChapter(id, { content: result.content, wordCount: result.wordCount })
    replaced += result.replaced
  }
  return { chapters: affected.length, replaced }
}
