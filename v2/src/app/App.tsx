import { ReactFlowProvider } from '@xyflow/react'
import { AiPanel } from '@/features/ai/AiPanel'
import '@/features/ai/menuContributions'
import '@/features/proofread/menuContributions'
import '@/features/spellcheck/menuContributions'
import '@/features/lunaris/fieldReactions'
import '@/features/stats/skyFromWriting'
import { Binder } from '@/features/binder/Binder'
import { WorkspaceCanvas } from '@/features/canvas/WorkspaceCanvas'
import { CodexInspector } from '@/features/codex/CodexInspector'
import { WriteView } from '@/features/editor/WriteView'
import { ExportDialog } from '@/features/export/ExportDialog'
import { QuickJump } from '@/features/navigation/QuickJump'
import { useGlobalHotkeys } from '@/features/navigation/useGlobalHotkeys'
import { SearchPanel } from '@/features/search/SearchPanel'
import { useSearchStore } from '@/features/search/searchStore'
import { useWritingModeStore } from '@/features/editor/writingModeStore'
import { OutlineView } from '@/features/outline/OutlineView'
import { TimelineView } from '@/features/timeline/TimelineView'
import { NewProjectDialog } from '@/features/project/NewProjectDialog'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { StatsDialog } from '@/features/stats/StatsDialog'
import { SnapshotsDialog } from '@/features/snapshots/SnapshotsDialog'
import { BackgroundLayer, UiLayers } from '@/ui'
import { appCommands } from './appCommands'
import { TitleBar } from './TitleBar'
import './app.css'

/**
 * One frameless window, three columns: binder (or project search) | workspace | Lunaris.
 * The workspace switches between the canvas overview, the outline, the timeline and the writing view.
 */
export function App() {
  useGlobalHotkeys(appCommands)
  const view = useWorkspaceStore((s) => s.view)
  const aiPanelOpen = useWorkspaceStore((s) => s.aiPanelOpen)
  const searchOpen = useSearchStore((s) => s.open)
  // Focus mode: only the writing view, no binder or Lunaris.
  const focus = useWritingModeStore((s) => s.focus) && view === 'write'

  return (
    <ReactFlowProvider>
      <BackgroundLayer />
      <div className={`shell ${aiPanelOpen && !focus ? '' : 'shell--no-ai'} ${focus ? 'shell--focus' : ''}`}>
        <TitleBar />
        {!focus && (searchOpen ? <SearchPanel /> : <Binder />)}
        <main className="workspace">
          {view === 'canvas' && (
            <>
              <WorkspaceCanvas />
              <CodexInspector />
            </>
          )}
          {view === 'outline' && <OutlineView />}
          {view === 'timeline' && <TimelineView />}
          {view === 'write' && <WriteView />}
        </main>
        {aiPanelOpen && !focus && <AiPanel />}
      </div>
      <QuickJump />
      <NewProjectDialog />
      <SnapshotsDialog />
      <ExportDialog />
      <StatsDialog />
      <UiLayers />
    </ReactFlowProvider>
  )
}
