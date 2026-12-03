import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore, type WorkspaceView } from '@/features/project/workspaceStore'
import { useSearchStore } from '@/features/search/searchStore'
import { Icon, useKeys, useSettingsStore, type CommandId, type IconName } from '@/ui'

/** One rail button: an icon with a themed tooltip (its name and current shortcut). */
function RailButton({ icon, label, keys, active, disabled, onClick }: { icon: IconName; label: string; keys?: CommandId; active?: boolean; disabled?: boolean; onClick: () => void }) {
  const shortcut = useKeys(keys ?? 'app.settings')
  return (
    <button
      className={active ? 'rail-btn rail-btn--on' : 'rail-btn'}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      data-tip={label}
      data-tip-keys={keys ? shortcut : undefined}
      onClick={onClick}
    >
      <Icon name={icon} size={20} />
    </button>
  )
}

const VIEWS: { view: WorkspaceView; icon: IconName; label: string; keys?: CommandId }[] = [
  { view: 'canvas', icon: 'canvas', label: 'Canvas' },
  { view: 'ideas', icon: 'ideas', label: 'Ideas board', keys: 'view.ideas' },
  { view: 'outline', icon: 'outline', label: 'Outline', keys: 'view.outline' },
  { view: 'timeline', icon: 'timeline', label: 'Timeline', keys: 'view.timeline' },
  { view: 'write', icon: 'write', label: 'Write', keys: 'view.toggleWrite' },
  { view: 'read', icon: 'read', label: 'Read the manuscript', keys: 'view.read' },
]

/**
 * The side rail: the views at the top; then what the left panel shows
 * (chapters or Find), where clicking the one already showing collapses the
 * panel for more room; Settings at the bottom.
 */
export function Rail() {
  const ws = useWorkspaceStore()
  const findOpen = useSearchStore((s) => s.open)
  const hasChapters = useProjectStore((s) => s.project.chapterOrder.length > 0)

  const show = (view: WorkspaceView) => {
    if (view === 'canvas') ws.showCanvas()
    else if (view === 'outline') ws.showOutline()
    else if (view === 'timeline') ws.showTimeline()
    else if (view === 'ideas') ws.showIdeas()
    else if (view === 'read') ws.showReading()
    else ws.showWrite()
  }
  /** Show the panel in this mode, or collapse it if it's already showing that. */
  const panel = (find: boolean) => {
    if (ws.sidePanelOpen && findOpen === find) ws.setSidePanelOpen(false)
    else if (find) useSearchStore.getState().openPanel()
    else {
      useSearchStore.getState().close()
      ws.setSidePanelOpen(true)
    }
  }

  return (
    <nav className="rail" aria-label="Views and panels" data-area="rail">
      {VIEWS.map((v) => (
        <RailButton
          key={v.view}
          icon={v.icon}
          label={v.view === 'write' ? 'Write (the last chapter you opened)' : v.label}
          keys={v.keys}
          active={ws.view === v.view}
          disabled={(v.view === 'write' || v.view === 'read') && !hasChapters}
          onClick={() => show(v.view)}
        />
      ))}
      <span className="rail-sep" />
      <RailButton icon="chapters" label={ws.sidePanelOpen && !findOpen ? 'Chapters (click to hide the panel)' : 'Chapters'} keys="panel.toggle" active={ws.sidePanelOpen && !findOpen} onClick={() => panel(false)} />
      <RailButton icon="search" label={ws.sidePanelOpen && findOpen ? 'Find (click to hide the panel)' : 'Find chapters, notes and text'} keys="nav.quickJump" active={ws.sidePanelOpen && findOpen} onClick={() => panel(true)} />
      <span className="rail-fill" />
      <RailButton icon="settings" label="Settings" keys="app.settings" onClick={() => useSettingsStore.getState().open()} />
    </nav>
  )
}
