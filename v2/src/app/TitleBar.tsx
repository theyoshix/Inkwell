import { useEffect, useState } from 'react'
import { useProjectStore, type SaveState } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { appWindow } from '@/lib/platform/window'
import { MoonPhase, openMenuBelow, useSkyStore } from '@/ui'
import { appMenuEntries } from './appCommands'

const SAVE_LABEL: Record<SaveState, string> = {
  unsaved: 'Not saved yet',
  dirty: 'Unsaved changes',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Save failed',
}

/**
 * Frameless window title bar: app menu, project, view switch, status, and our
 * own window buttons. Empty areas drag the window (double-click maximizes).
 */
export function TitleBar() {
  const title = useProjectStore((s) => s.project.title)
  const caption = useSkyStore((s) => s.caption)
  const saveState = useProjectStore((s) => s.saveState)
  const saveError = useProjectStore((s) => s.saveError)
  const { view, activeChapterId, showCanvas, showOutline, showTimeline, openChapter, toggleAiPanel, aiPanelOpen, setQuickJumpOpen } = useWorkspaceStore()

  return (
    <header className="titlebar" data-tauri-drag-region>
      <button
        className="titlebar-brand"
        aria-haspopup="menu"
        data-tip={caption ? `Menu · ${caption}` : 'Menu'}
        onClick={(e) => openMenuBelow(e.currentTarget, appMenuEntries())}
      >
        {/* The sigil is a live moon: today's progress toward your daily goal (or the real moon). */}
        <span className="titlebar-sigil"><MoonPhase size={15} /></span>
        Inkwell
        <span className="titlebar-caret" aria-hidden>▾</span>
      </button>

      <span className="titlebar-project" data-tauri-drag-region>{title}</span>

      <div className="view-switch" role="tablist">
        <button role="tab" aria-selected={view === 'canvas'} onClick={showCanvas} data-tip="Canvas" data-tip-keys="Ctrl+E">
          Canvas
        </button>
        <button role="tab" aria-selected={view === 'outline'} onClick={showOutline} data-tip="Outline: every chapter with synopsis, status and targets" data-tip-keys="Ctrl+Shift+O">
          Outline
        </button>
        <button role="tab" aria-selected={view === 'timeline'} onClick={showTimeline} data-tip="Timeline: chapters in story order, and who appears where" data-tip-keys="Ctrl+Shift+L">
          Timeline
        </button>
        <button
          role="tab"
          aria-selected={view === 'write'}
          disabled={!activeChapterId}
          onClick={() => activeChapterId && openChapter(activeChapterId)}
          data-tip="Writing view"
          data-tip-keys="Ctrl+E"
        >
          Write
        </button>
      </div>

      <div className="titlebar-fill" data-tauri-drag-region />

      <span
        className={`save-state save-state--${saveState}`}
        data-tip={saveError ?? (saveState === 'unsaved' ? 'Use Save as… in the menu to pick a folder' : undefined)}
        data-tauri-drag-region
      >
        {SAVE_LABEL[saveState]}
      </span>
      <button onClick={() => setQuickJumpOpen(true)} data-tip="Jump to a chapter or note" data-tip-keys="Ctrl+K">Jump</button>
      <button
        className={aiPanelOpen ? 'titlebar-toggle--on' : ''}
        onClick={toggleAiPanel}
        data-tip={aiPanelOpen ? 'Hide Lunaris' : 'Show Lunaris'}
      >
        Lunaris
      </button>

      <WindowControls />
    </header>
  )
}

function WindowControls() {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!appWindow.available) return
    let unlisten: (() => void) | undefined
    const sync = () => void appWindow.isMaximized().then(setMaximized)
    sync()
    void appWindow.onResized(sync).then((u) => (unlisten = u))
    return () => unlisten?.()
  }, [])

  if (!appWindow.available) return null
  return (
    <div className="window-controls">
      <button aria-label="Minimize" onClick={() => void appWindow.minimize()}>
        <svg viewBox="0 0 10 10" aria-hidden><path d="M1 5h8" /></svg>
      </button>
      <button aria-label={maximized ? 'Restore' : 'Maximize'} onClick={() => void appWindow.toggleMaximize()}>
        {maximized
          ? <svg viewBox="0 0 10 10" aria-hidden><path d="M2.5 3.5h4v4h-4zM3.5 3.5v-1h4v4h-1" /></svg>
          : <svg viewBox="0 0 10 10" aria-hidden><path d="M1.5 1.5h7v7h-7z" /></svg>}
      </button>
      <button className="window-close" aria-label="Close" onClick={() => void appWindow.close()}>
        <svg viewBox="0 0 10 10" aria-hidden><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg>
      </button>
    </div>
  )
}
