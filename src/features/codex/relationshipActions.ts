/**
 * Relationship actions shared by the canvas (drag between cards, right-click
 * an edge) and the codex inspector, so both ask and act the same way.
 */
import { createElement } from 'react'
import { entryLabel } from '@/domain/kinds'
import { linkKindInfo, linkKindsOf, PLAIN_LINK } from '@/domain/linkKinds'
import type { Id, Relationship } from '@/domain/types'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { useLinkKindsStore } from '@/features/linkKinds/linkKindsStore'
import { useProjectStore } from '@/features/project/projectStore'
import { askText, showMessage, type MenuEntry } from '@/ui'

const LABEL_HINT = 'Optional: friend, rival, family, mentor, lives in, owns, echoes…'

/** A card's name for messages: an entry's name or a chapter's title. */
function cardName(id: Id): string {
  const { project } = useProjectStore.getState()
  const note = project.notes?.[id]
  if (note) {
    // A note goes by its first few words.
    const text = note.text.trim().replace(/\s+/g, ' ')
    return text ? `“${text.length > 24 ? `${text.slice(0, 23)}…` : text}”` : 'a note'
  }
  const entry = project.codex[id]
  if (entry) return entryLabel(project, entry)
  return project.chapters[id]?.title ?? '?'
}

/**
 * Link two cards right away, with no label: links don't need words (right-click
 * the line to add one). `sides` are the points the writer drew between, if any.
 */
export async function createRelationship(from: Id, to: Id, sides?: Pick<Relationship, 'fromSide' | 'toSide'>): Promise<void> {
  if (from === to) return
  if (!useProjectStore.getState().addRelationship(from, to, '', sides)) {
    // Say "already linked" only when that's why (not for a card that's gone).
    const linked = useProjectStore.getState().project.relationships.some((r) => (r.from === from && r.to === to) || (r.from === to && r.to === from))
    if (linked) await showMessage({ title: 'Already linked', message: `${cardName(from)} and ${cardName(to)} are already linked.` })
  }
}

/** Ask for a link's label (empty removes it). */
export async function renameRelationship(rel: Relationship): Promise<void> {
  const label = await askText({ title: rel.label ? 'Change label' : 'Add a label', label: `${cardName(rel.from)} and ${cardName(rel.to)}`, initial: rel.label, placeholder: LABEL_HINT, confirmLabel: 'Save' })
  if (label !== null) useProjectStore.getState().updateRelationship(rel.id, { label })
}

/** Menu entries for one link: label, its kind (each with its line), remove. (Links have no direction.) */
export function relationshipMenu(rel: Relationship): MenuEntry[] {
  const { deleteRelationship, updateRelationship, project } = useProjectStore.getState()
  const current = linkKindInfo(project, rel.kind).id
  return [
    { kind: 'heading', label: rel.label ? `${cardName(rel.from)} · ${rel.label} · ${cardName(rel.to)}` : `${cardName(rel.from)} · ${cardName(rel.to)}` },
    { label: rel.label ? 'Change label…' : 'Add a label…', onSelect: () => void renameRelationship(rel) },
    { kind: 'heading', label: 'Kind' },
    ...linkKindsOf(project).map(
      (k): MenuEntry => ({
        label: k.id === PLAIN_LINK ? 'Plain link' : k.label,
        icon: createElement(LineSwatch, { info: k }),
        checked: k.id === current,
        onSelect: () => updateRelationship(rel.id, { kind: k.id === PLAIN_LINK ? undefined : k.id }),
      }),
    ),
    { label: 'New kind of link…', onSelect: () => useLinkKindsStore.getState().show(rel.id) },
    { kind: 'separator' },
    { label: 'Remove link', danger: true, onSelect: () => deleteRelationship(rel.id) },
  ]
}
