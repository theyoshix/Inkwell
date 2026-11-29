/**
 * Relationship actions shared by the canvas (drag between cards, right-click
 * an edge) and the codex inspector, so both ask and act the same way.
 */
import type { Id, Relationship } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { askText, showMessage, type MenuEntry } from '@/ui'

const LABEL_HINT = 'e.g. Hunts, Sister of, Owes a debt to, Guards'

/** Ask for a label, then link `from` → `to`. Does nothing if cancelled. */
export async function createRelationship(from: Id, to: Id): Promise<void> {
  const { project } = useProjectStore.getState()
  const a = project.codex[from]
  const b = project.codex[to]
  if (!a || !b || from === to) return
  const label = await askText({
    title: 'New relationship',
    label: `${a.name} → … → ${b.name}`,
    placeholder: LABEL_HINT,
    confirmLabel: 'Link',
  })
  if (label === null) return
  if (!useProjectStore.getState().addRelationship(from, to, label)) {
    await showMessage({ title: 'Already linked', message: `${a.name} → ${label.trim() || '(no label)'} → ${b.name} already exists.` })
  }
}

/** Ask for a new label for a relationship. */
export async function renameRelationship(rel: Relationship): Promise<void> {
  const label = await askText({ title: 'Rename relationship', label: 'Label', initial: rel.label, placeholder: LABEL_HINT, confirmLabel: 'Rename' })
  if (label !== null) useProjectStore.getState().updateRelationship(rel.id, { label })
}

/** Menu entries for one relationship: rename, reverse, delete. */
export function relationshipMenu(rel: Relationship): MenuEntry[] {
  const { project, updateRelationship, deleteRelationship } = useProjectStore.getState()
  const from = project.codex[rel.from]?.name ?? '?'
  const to = project.codex[rel.to]?.name ?? '?'
  return [
    { kind: 'heading', label: `${from} → ${rel.label || '…'} → ${to}` },
    { label: 'Rename…', onSelect: () => void renameRelationship(rel) },
    { label: 'Reverse direction', onSelect: () => updateRelationship(rel.id, { from: rel.to, to: rel.from }) },
    { kind: 'separator' },
    { label: 'Delete relationship', danger: true, onSelect: () => deleteRelationship(rel.id) },
  ]
}
