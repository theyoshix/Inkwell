import type { CodexEntry, CodexKind } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askText, Select } from '@/ui'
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

      <label className="inspector-check">
        <input type="checkbox" checked={!!entry.pinned} onChange={(e) => patch({ pinned: e.target.checked })} />
        Always give Lunaris this entry
      </label>
    </aside>
  )
}
