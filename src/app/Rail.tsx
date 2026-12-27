import { useCodexPanelStore } from '@/features/codex/codexPanelStore'
import { useCuttingsStore } from '@/features/cuttings/cuttingsStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore, type WorkspaceView } from '@/features/project/workspaceStore'
import { useResearchStore } from '@/features/research/researchStore'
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
  { view: 'grid', icon: 'grid', label: 'Plot grid', keys: 'view.grid' },
  { view: 'write', icon: 'write', label: 'Write', keys: 'view.toggleWrite' },
  { view: 'layout', icon: 'layout', label: 'Layout: the finished pages', keys: 'view.layout' },
  { view: 'read', icon: 'read', label: 'Read the manuscript', keys: 'view.read' },
]

/** What the left panel can show. */
type PanelMode = 'chapters' | 'codex' | 'find' | 'research' | 'cuttings'

/**
 * The side rail: the views at the top; then what the left panel shows
 * (chapters, the codex, Find, the research shelf or the cuttings), where clicking the one already
 * showing collapses the panel for more room; Settings at the bottom.
 */
export function Rail() {
  const ws = useWorkspaceStore()
  const findOpen = useSearchStore((s) => s.open)
  const researchOpen = useResearchStore((s) => s.open)
  const codexOpen = useCodexPanelStore((s) => s.open)
  const cuttingsOpen = useCuttingsStore((s) => s.open)
  const hasChapters = useProjectStore((s) => s.project.chapterOrder.length > 0)
  const mode: PanelMode = codexOpen ? 'codex' : cuttingsOpen ? 'cuttings' : researchOpen ? 'research' : findOpen ? 'find' : 'chapters'
  const showing = (m: PanelMode) => ws.sidePanelOpen && mode === m

  const show = (view: WorkspaceView) => {
    if (view === 'canvas') ws.showCanvas()
    else if (view === 'outline') ws.showOutline()
    else if (view === 'timeline') ws.showTimeline()
    else if (view === 'grid') ws.showGrid()
    else if (view === 'ideas') ws.showIdeas()
    else if (view === 'layout') ws.showLayout()
    else if (view === 'read') ws.showReading()
    else ws.showWrite()
  }
  /** Show the panel in this mode, or collapse it if it's already showing that. */
  const panel = (m: PanelMode) => {
    if (showing(m)) ws.setSidePanelOpen(false)
    else if (m === 'codex') useCodexPanelStore.getState().openPanel()
    else if (m === 'find') useSearchStore.getState().openPanel()
    else if (m === 'research') useResearchStore.getState().openPanel()
    else if (m === 'cuttings') useCuttingsStore.getState().openPanel()
    else {
      useCodexPanelStore.getState().close()
      useCuttingsStore.getState().close()
      useSearchStore.getState().close()
      useResearchStore.getState().close()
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
          disabled={(v.view === 'write' || v.view === 'layout' || v.view === 'read') && !hasChapters}
          onClick={() => show(v.view)}
        />
      ))}
      <span className="rail-sep" />
      <RailButton icon="chapters" label={showing('chapters') ? 'Chapters (click to hide the panel)' : 'Chapters'} keys="panel.toggle" active={showing('chapters')} onClick={() => panel('chapters')} />
      <RailButton icon="codex" label={showing('codex') ? 'Codex (click to hide the panel)' : 'Codex: characters, places and the rest'} keys="panel.codex" active={showing('codex')} onClick={() => panel('codex')} />
      <RailButton icon="search" label={showing('find') ? 'Find (click to hide the panel)' : 'Find chapters, notes and text'} keys="nav.quickJump" active={showing('find')} onClick={() => panel('find')} />
      <RailButton icon="shelf" label={showing('research') ? 'Research (click to hide the panel)' : 'Research: quotes, pictures and links'} active={showing('research')} onClick={() => panel('research')} />
      <RailButton icon="scissors" label={showing('cuttings') ? 'Cuttings (click to hide the panel)' : 'Cuttings: passages you took out'} active={showing('cuttings')} onClick={() => panel('cuttings')} />
      <span className="rail-fill" />
      <RailButton icon="settings" label="Settings" keys="app.settings" onClick={() => useSettingsStore.getState().open()} />
    </nav>
  )
}
