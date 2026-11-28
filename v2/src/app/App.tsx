import { ReactFlowProvider } from '@xyflow/react'
import { AiPanel } from '@/features/ai/AiPanel'
import '@/features/ai/menuContributions'
import '@/features/spellcheck/menuContributions'
import { Binder } from '@/features/binder/Binder'
import { WorkspaceCanvas } from '@/features/canvas/WorkspaceCanvas'
import { CodexInspector } from '@/features/codex/CodexInspector'
import { WriteView } from '@/features/editor/WriteView'
import { QuickJump } from '@/features/navigation/QuickJump'
import { useGlobalHotkeys } from '@/features/navigation/useGlobalHotkeys'
import { NewProjectDialog } from '@/features/project/NewProjectDialog'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { UiLayers } from '@/ui'
import { appCommands } from './appCommands'
import { TitleBar } from './TitleBar'
import './app.css'

/**
 * One frameless window, three columns: binder | workspace | Lunaris.
 * The workspace switches between the canvas overview and the writing view.
 */
export function App() {
  useGlobalHotkeys(appCommands)
  const view = useWorkspaceStore((s) => s.view)
  const aiPanelOpen = useWorkspaceStore((s) => s.aiPanelOpen)

  return (
    <ReactFlowProvider>
      <div className={`shell ${aiPanelOpen ? '' : 'shell--no-ai'}`}>
        <TitleBar />
        <Binder />
        <main className="workspace">
          {view === 'canvas' ? (
            <>
              <WorkspaceCanvas />
              <CodexInspector />
            </>
          ) : (
            <WriteView />
          )}
        </main>
        {aiPanelOpen && <AiPanel />}
      </div>
      <QuickJump />
      <NewProjectDialog />
      <UiLayers />
    </ReactFlowProvider>
  )
}
