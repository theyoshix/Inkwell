import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Icon } from '@/ui'
import { EntryDossier } from './EntryDossier'
import { useFloatingCards } from './pinnedCards'
import './codex.css'

/**
 * The canvas's side panel for the selected entry: its full dossier
 * (EntryDossier). "Pop out" pins it as a floating card that stays open in
 * every view, and closes the panel.
 */
export function CodexInspector() {
  const id = useWorkspaceStore((s) => s.inspectedEntryId)
  const inspectEntry = useWorkspaceStore((s) => s.inspectEntry)
  const exists = useProjectStore((s) => !!(id && s.project.codex[id]))
  if (!id || !exists) return null

  return (
    <aside className="inspector" aria-label="Entry details" data-area="inspector">
      <div className="inspector-head">
        <button
          className="icon-btn"
          aria-label="Pop out as a floating card"
          data-tip="Pop out: keep this card open while you write"
          onClick={() => {
            useFloatingCards.getState().pin(id)
            inspectEntry(null)
          }}
        >
          <Icon name="popout" size={15} />
        </button>
        <button className="icon-btn" onClick={() => inspectEntry(null)} aria-label="Close" data-tip="Close">
          <Icon name="close" size={15} />
        </button>
      </div>
      <EntryDossier entryId={id} layout="full" onOpenEntry={inspectEntry} />
    </aside>
  )
}
