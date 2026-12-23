/** What's done to an entry from more than one place (its panel, its floating card, its card on the canvas). */
import { kindInfo, kindNoun } from '@/domain/kinds'
import { codexScope } from '@/domain/series'
import { newId, type CodexEntry, type CodexKind, type Id } from '@/domain/types'
import { spotNextTo } from '@/features/canvas/spotNextTo'
import { useProjectStore } from '@/features/project/projectStore'
import { askDelete } from '@/ui'
import { createRelationship } from './relationshipActions'

/** Change an entry, starting from its latest version (it may have changed since what's on screen was drawn). */
export function patchEntry(id: Id, patch: Partial<CodexEntry>): void {
  const { project, upsertCodexEntry } = useProjectStore.getState()
  const latest = project.codex[id]
  if (latest) upsertCodexEntry({ ...latest, ...patch })
}

/** Delete an entry and its links, after asking (undo brings both back). */
export async function deleteEntry(id: Id): Promise<void> {
  const { project } = useProjectStore.getState()
  const entry = project.codex[id]
  if (!entry) return
  const ok = await askDelete({
    title: `Delete ${entry.name.trim() || `this unnamed ${kindNoun(kindInfo(project, entry.kind))}`}?`,
    message: `The entry and its links will be removed from ${codexScope(project)}.`,
    confirmLabel: 'Delete',
    danger: true,
  })
  if (ok) useProjectStore.getState().deleteCodexEntry(id)
}

/**
 * Make a new entry and link one to it, its card beside that one's on the
 * canvas. One step to undo.
 * @returns The new entry's id.
 */
export function linkToNewEntry(from: Id, name: string, kind: CodexKind): Id {
  const { project, upsertCodexEntry, setCardPosition } = useProjectStore.getState()
  const id = newId('cx')
  const spot = spotNextTo(project, from)
  upsertCodexEntry({ id, kind, name, aliases: [], summary: '', fields: {} })
  if (spot) setCardPosition(id, spot)
  void createRelationship(from, id)
  return id
}
