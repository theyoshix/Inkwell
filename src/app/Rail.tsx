import { useCodexPanelStore } from '@/features/codex/codexPanelStore'
import { useCuttingsStore } from '@/features/cuttings/cuttingsStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore, type WorkspaceView } from '@/features/project/workspaceStore'
import { useResearchStore } from '@/features/research/researchStore'
import { useSearchStore } from '@/features/search/searchStore'
import { Icon, openContextMenu, useKeys, usePrefsStore, useSettingsStore, type CommandId, type IconName } from '@/ui'

/** One rail button: an icon, its name when names are shown, and a tooltip saying more (with its shortcut). */
function RailButton({ icon, name, label, keys, active, disabled, onClick }: { icon: IconName; name: string; label: string; keys?: CommandId; active?: boolean; disabled?: boolean; onClick: () => void }) {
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
      <span className="rail-btn-name">{name}</span>
    </button>
  )
}

/** The views, by when in the writing they're for. */
const VIEW_GROUPS: { name: string; views: { view: WorkspaceView; icon: IconName; name: string; label: string; keys?: CommandId }[] }[] = [
  {
    name: 'Plan',
    views: [
      { view: 'canvas', icon: 'canvas', name: 'Canvas', label: 'Canvas' },
      { view: 'ideas', icon: 'ideas', name: 'Ideas', label: 'Ideas board', keys: 'view.ideas' },
      { view: 'outline', icon: 'outline', name: 'Outline', label: 'Outline', keys: 'view.outline' },
      { view: 'timeline', icon: 'timeline', name: 'Timeline', label: 'Timeline', keys: 'view.timeline' },
      { view: 'grid', icon: 'grid', name: 'Plot grid', label: 'Plot grid', keys: 'view.grid' },
    ],
  },
  { name: 'Write', views: [{ view: 'write', icon: 'write', name: 'Write', label: 'Write (the last chapter you opened)', keys: 'view.toggleWrite' }] },
  {
    name: 'Finish',
    views: [
      { view: 'layout', icon: 'layout', name: 'Layout', label: 'Layout: the finished pages', keys: 'view.layout' },
      { view: 'read', icon: 'read', name: 'Read', label: 'Read the manuscript', keys: 'view.read' },
    ],
  },
]
/** Views of the manuscript, which need one. */
const NEEDS_CHAPTERS: WorkspaceView[] = ['write', 'layout', 'read']

/** What the left panel can show. */
type PanelMode = 'chapters' | 'codex' | 'find' | 'research' | 'cuttings'

const PANELS: { mode: PanelMode; icon: IconName; name: string; label: string; keys?: CommandId }[] = [
  { mode: 'chapters', icon: 'chapters', name: 'Chapters', label: 'Chapters', keys: 'panel.toggle' },
  { mode: 'codex', icon: 'codex', name: 'Codex', label: 'Codex: characters, places and the rest', keys: 'panel.codex' },
  { mode: 'find', icon: 'search', name: 'Find', label: 'Find chapters, notes and text', keys: 'nav.quickJump' },
  { mode: 'research', icon: 'shelf', name: 'Research', label: 'Research: quotes, pictures and links' },
  { mode: 'cuttings', icon: 'scissors', name: 'Cuttings', label: 'Cuttings: passages you took out' },
]

/**
 * The side rail, in named groups: the views, by when in the writing they're
 * for (Plan, Write, Finish); then what the left panel shows, where clicking
 * the one already showing collapses the panel for more room; Settings at the
 * bottom. Names show beside the icons unless they're turned off
 * (`Prefs.railLabels`; a right-click here, or Settings → Appearance) or the
 * window is narrow.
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

  const menu = (e: React.MouseEvent) => {
    const { railLabels, set } = usePrefsStore.getState()
    openContextMenu(e, [{ label: 'Names beside the icons', checked: railLabels, onSelect: () => set({ railLabels: !railLabels }) }])
  }

  return (
    <nav className="rail" aria-label="Views and panels" data-area="rail" onContextMenu={menu}>
      <div className="rail-list">
        {VIEW_GROUPS.map((g) => (
          <div key={g.name} className="rail-group" role="group" aria-label={g.name}>
            <span className="rail-head" aria-hidden>
              {g.name}
            </span>
            {g.views.map((v) => (
              <RailButton key={v.view} icon={v.icon} name={v.name} label={v.label} keys={v.keys} active={ws.view === v.view} disabled={NEEDS_CHAPTERS.includes(v.view) && !hasChapters} onClick={() => show(v.view)} />
            ))}
          </div>
        ))}
        <div className="rail-group rail-group--panel" role="group" aria-label="Left panel">
          <span className="rail-head" aria-hidden>
            Left panel
          </span>
          {PANELS.map((p) => (
            <RailButton key={p.mode} icon={p.icon} name={p.name} label={showing(p.mode) ? `${p.name} (click to hide the panel)` : p.label} keys={p.keys} active={showing(p.mode)} onClick={() => panel(p.mode)} />
          ))}
        </div>
        <span className="rail-fill" />
        <RailButton icon="settings" name="Settings" label="Settings" keys="app.settings" onClick={() => useSettingsStore.getState().open()} />
      </div>
    </nav>
  )
}
