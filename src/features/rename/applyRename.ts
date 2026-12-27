import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { replaceInChapters } from '@/features/search/replaceInProject'
import { renameCodex, renameNotes, renameOptions, type RenameChoice } from './renameEverywhere'

/** What a rename changed. */
export interface RenameSummary {
  chapters: number
  replaced: number
}

/**
 * Rename an entry everywhere chosen: the chosen chapters' prose first (each
 * snapshotted beforehand, "Before renaming …", so it can be brought back per
 * chapter; the open chapter goes through the editor, so Ctrl+Z works there
 * too), then the codex as one undoable change.
 */
export async function applyRename(choice: RenameChoice, chapters: readonly Id[]): Promise<RenameSummary> {
  const entry = useProjectStore.getState().project.codex[choice.entryId]
  const oldName = entry?.name.trim()
  const newName = choice.newName.trim()
  if (!oldName || !newName || oldName === newName) return { chapters: 0, replaced: 0 }
  const done = await replaceInChapters(chapters, renameOptions(oldName), newName, `Before renaming “${oldName}” to “${newName}”`)
  useProjectStore.getState().change((p) => ({ ...p, codex: renameCodex(p, choice), relationships: renameNotes(p, choice) }), { label: 'rename everywhere' })
  return done
}
