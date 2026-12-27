/**
 * Relationship actions shared by the canvas (drag between cards, right-click
 * an edge) and the codex inspector, so both ask and act the same way.
 */
import { createElement } from 'react'
import { entryLabel } from '@/domain/kinds'
import { linkInfo, linkKindInfo, linkKindsOf, PLAIN_LINK } from '@/domain/linkKinds'
import { linkAt, patchLink, removeStep, stepAt, type LinkPart } from '@/domain/linkSteps'
import { linksBetween, moveLink, pairNote, twinLink } from '@/domain/links'
import { newId, type Id, type LinkKind, type Relationship } from '@/domain/types'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { linkColorCss } from '@/features/canvas/linkStyle'
import { sinceWords } from './linkTime'
import { useLinkKindsStore } from '@/features/linkKinds/linkKindsStore'
import { useProjectStore } from '@/features/project/projectStore'
import { askDelete, askText, type MenuEntry } from '@/ui'

const LABEL_HINT = 'Optional: friend, rival, family, mentor, lives in, owns, echoes…'

/**
 * Add a link with its words and kind as one step to undo.
 * @returns What's wrong, in words, when it can't be added; null once it is.
 */
export function addLinkWith(from: Id, to: Id, label: string, kind?: LinkKind, sides?: Pick<Relationship, 'fromSide' | 'toSide'>): string | null {
  const { project, change } = useProjectStore.getState()
  const said = label.trim()
  if (!said && !kind) return 'Say what links them, or pick a kind.'
  if (twinLink(project, from, to, said)) return said ? 'They have that link already.' : 'They have a link without words already.'
  change((p) => ({ ...p, relationships: [...p.relationships, { id: newId('rel'), from, to, label: said, ...(kind && { kind }), ...sides }] }), { label: 'link cards' })
  return null
}

/** A card's name for messages: an entry's name or a chapter's title. */
export function cardName(id: Id): string {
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

/** Remove a link. The last one between two cards takes their note with it, so then it asks first. */
export async function removeRelationship(rel: Relationship): Promise<void> {
  const { project, deleteRelationship } = useProjectStore.getState()
  const last = linksBetween(project, rel.from, rel.to).length === 1
  if (last && pairNote(project, rel.from, rel.to)) {
    const ok = await askDelete({ title: 'Remove link', message: `It’s the only link between ${cardName(rel.from)} and ${cardName(rel.to)}, and your note on them goes with it.`, confirmLabel: 'Remove', danger: true })
    if (!ok) return
  }
  deleteRelationship(rel.id)
}

/** Change a link's words or kind: how it starts, or one of its steps. */
function editLink(part: LinkPart, patch: Partial<Pick<Relationship, 'label' | 'kind'>>): void {
  useProjectStore.getState().change((p) => patchLink(p, part, patch), { label: 'edit link', key: `link:${part.link}:${part.step ?? ''}` })
}

/** Ask for a link's label (empty removes it). */
async function renameRelationship(rel: Relationship, part: LinkPart): Promise<void> {
  const label = await askText({ title: rel.label ? 'Change label' : 'Add a label', label: `${cardName(rel.from)} and ${cardName(rel.to)}`, initial: rel.label, placeholder: LABEL_HINT, confirmLabel: 'Save' })
  if (label !== null) editLink(part, { label })
}

/** What a link's menu can do beyond the link itself, and the chapter it's looked at in. */
export interface LinkMenuOptions {
  /** Opens the form for another link between the same cards, wherever that is. */
  another?: () => void
  /** Opens the form for how it changes from a chapter on. */
  change?: () => void
  /** The chapter it's looked at in (null: the start): its words, kind and color there are what's edited. */
  asOf?: Id | null
}

/**
 * Menu entries for one link as it stands at a chapter: label, color, its kind
 * (each with its line), how it changes, remove. (Links have no direction.)
 */
export function relationshipMenu({ id }: Pick<Relationship, 'id'>, { another, change, asOf = null }: LinkMenuOptions = {}): MenuEntry[] {
  const { project } = useProjectStore.getState()
  const link = project.relationships.find((r) => r.id === id)
  if (!link) return []
  const step = stepAt(link, project, asOf)
  const rel = linkAt(link, project, asOf)
  const part: LinkPart = { link: id, ...(step && { step: step.id }) }
  const current = linkKindInfo(project, rel.kind).id
  const pair = linksBetween(project, rel.from, rel.to)
  return [
    { kind: 'heading', label: rel.label ? `${cardName(rel.from)} · ${rel.label} · ${cardName(rel.to)}` : `${cardName(rel.from)} · ${cardName(rel.to)}` },
    { label: rel.label ? 'Change label…' : 'Add a label…', onSelect: () => void renameRelationship(rel, part) },
    {
      label: 'Color…',
      icon: createElement('span', { className: 'kind-swatch', style: { background: linkColorCss(linkInfo(project, rel).color) } }),
      onSelect: () => useLinkKindsStore.getState().showColor(part),
    },
    ...(change && project.chapterOrder.length > 0 ? [{ label: 'It changes later…', onSelect: change }] : []),
    ...(step ? [{ label: `Remove the change ${sinceWords(project, { step, rel })}`, onSelect: () => useProjectStore.getState().change((p) => removeStep(p, part), { label: 'remove a change' }) }] : []),
    ...(another ? [{ label: 'Add another link…', onSelect: another }] : []),
    ...(pair.length > 1 && pair[0].id !== rel.id ? [{ label: 'Make this the top link', onSelect: () => useProjectStore.getState().change((p) => moveLink(p, rel.id, 0), { label: 'reorder links' }) }] : []),
    { kind: 'heading', label: 'Kind' },
    ...linkKindsOf(project).map(
      (k): MenuEntry => ({
        label: k.id === PLAIN_LINK ? 'Plain link' : k.label,
        icon: createElement(LineSwatch, { info: k }),
        checked: k.id === current,
        onSelect: () => editLink(part, { kind: k.id === PLAIN_LINK ? undefined : k.id }),
      }),
    ),
    { label: 'New kind of link…', onSelect: () => useLinkKindsStore.getState().show(part) },
    { kind: 'separator' },
    { label: 'Remove link', danger: true, onSelect: () => void removeRelationship(rel) },
  ]
}
