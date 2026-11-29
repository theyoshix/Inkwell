import type { CodexEntry, CodexKind } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { CardFace } from '@/features/canvas/cards'
import { cardImageMenu } from '@/features/canvas/cardImages'
import { askText, openMenuBelow, Select, Switch } from '@/ui'
import { createRelationship, relationshipMenu, renameRelationship } from './relationshipActions'
import './codex.css'

const KINDS: { value: CodexKind; label: string }[] = [
  { value: 'character', label: 'Character' },
  { value: 'item', label: 'Item' },
  { value: 'location', label: 'Location' },
  { value: 'faction', label: 'Faction' },
  { value: 'lore', label: 'Lore' },
]

/** Edit panel for the selected codex entry (characters, items, places, lore). */
export function CodexInspector() {
  const id = useWorkspaceStore((s) => s.inspectedEntryId)
  const inspectEntry = useWorkspaceStore((s) => s.inspectEntry)
  const entry = useProjectStore((s) => (id ? s.project.codex[id] : undefined))
  const image = useProjectStore((s) => (entry?.image ? s.project.images?.[entry.image] : undefined))
  const upsert = useProjectStore((s) => s.upsertCodexEntry)
  if (!entry) return null

  const patch = (p: Partial<CodexEntry>) => upsert({ ...entry, ...p })
  const fieldRows = Object.entries(entry.fields)

  return (
    <aside className="inspector" aria-label={`${entry.name} details`}>
      <div className="inspector-head">
        <Select value={entry.kind} options={KINDS} onChange={(kind) => patch({ kind })} ariaLabel="Kind" />
        <button className="icon-btn" onClick={() => inspectEntry(null)} aria-label="Close" data-tip="Close">×</button>
      </div>

      <button
        className="inspector-face"
        aria-label={image ? `Change ${entry.name}'s image` : `Add an image for ${entry.name}`}
        data-tip={image ? 'Change or remove the image' : 'Add an image (or drop one on the card)'}
        onClick={(e) => openMenuBelow(e.currentTarget, cardImageMenu(entry.id))}
      >
        <CardFace kind={entry.kind} name={entry.name || '?'} image={image} size={84} />
      </button>

      <label>Name<input value={entry.name} onChange={(e) => patch({ name: e.target.value })} /></label>
      <label>
        Also known as
        <input
          value={entry.aliases.join(', ')}
          placeholder="Comma-separated; used to detect mentions"
          onChange={(e) => patch({ aliases: e.target.value.split(',').map((a) => a.trim()).filter(Boolean) })}
        />
      </label>
      <label>Summary<textarea rows={4} value={entry.summary} onChange={(e) => patch({ summary: e.target.value })} /></label>

      {fieldRows.map(([key, value]) => (
        <label key={key}>
          {key}
          <textarea rows={2} value={value} onChange={(e) => patch({ fields: { ...entry.fields, [key]: e.target.value } })} />
        </label>
      ))}
      <button
        onClick={async () => {
          const name = await askText({
            title: 'Add field',
            label: 'Field name',
            placeholder: 'e.g. Voice & Tone, Appearance, Climate',
            confirmLabel: 'Add',
          })
          // Re-read the entry: it may have changed while the dialog was open.
          const latest = useProjectStore.getState().project.codex[entry.id]
          if (name && latest) upsert({ ...latest, fields: { ...latest.fields, [name]: '' } })
        }}
      >
        + Add field
      </button>

      <Switch label="Always give your companion this entry" checked={!!entry.pinned} onChange={(pinned) => patch({ pinned })} />

      <Relationships entryId={entry.id} />
    </aside>
  )
}

/** The entry's links (to entries or chapters), with label / remove and "link to…". */
function Relationships({ entryId }: { entryId: string }) {
  const relationships = useProjectStore((s) => s.project.relationships)
  const codex = useProjectStore((s) => s.project.codex)
  const chapters = useProjectStore((s) => s.project.chapters)
  const chapterOrder = useProjectStore((s) => s.project.chapterOrder)
  const nameOf = (id: string) => codex[id]?.name ?? chapters[id]?.title
  const mine = relationships.filter((r) => (r.from === entryId || r.to === entryId) && nameOf(r.from) !== undefined && nameOf(r.to) !== undefined)
  const others = [
    ...Object.values(codex)
      .filter((e) => e.id !== entryId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((e) => ({ value: e.id, label: `${e.name} (${e.kind})` })),
    ...chapterOrder.filter((id) => chapters[id]).map((id, i) => ({ value: id, label: `Chapter ${i + 1}: ${chapters[id].title}` })),
  ]

  return (
    <section className="inspector-relations" aria-label="Links">
      <h3>Links</h3>
      {mine.length === 0 && <p className="muted">None yet. Link from here, or drag between cards' points on the canvas.</p>}
      <ul>
        {mine.map((r) => {
          const other = nameOf(r.from === entryId ? r.to : r.from)
          return (
            <li key={r.id} className="inspector-relation">
              <button className="inspector-relation-text" onClick={() => void renameRelationship(r)} data-tip={r.label ? 'Change the label' : 'Add a label'}>
                {other}
                {r.label && <span className="muted"> · {r.label}</span>}
              </button>
              <button
                className="icon-btn"
                aria-label={`More for the link with ${other}`}
                data-tip="Label or remove"
                onClick={(e) => openMenuBelow(e.currentTarget, relationshipMenu(r))}
              >
                ⋯
              </button>
            </li>
          )
        })}
      </ul>
      {others.length > 0 && (
        <Select
          value=""
          placeholder="+ Link to…"
          options={others}
          onChange={(id) => void createRelationship(entryId, id)}
          ariaLabel="Link this entry to another"
        />
      )}
    </section>
  )
}
