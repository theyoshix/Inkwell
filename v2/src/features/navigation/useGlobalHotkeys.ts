import { useEffect } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useFindBarStore } from '@/features/editor/find/findBarStore'
import { useProofreadStore } from '@/features/proofread/proofreadStore'
import { useWritingModeStore } from '@/features/editor/writingModeStore'
import { useSearchStore } from '@/features/search/searchStore'
import { adjacentChapterIds } from './useAdjacentChapters'

/**
 * App-wide shortcuts:
 *   Ctrl+K        quick-jump palette
 *   Alt+↑ / Alt+↓ previous / next chapter
 *   Ctrl+E        toggle canvas / writing view
 *   Ctrl+Shift+O  outline view
 *   Ctrl+Shift+L  timeline view
 *   Ctrl+Shift+Enter  focus mode on/off (writing view); Esc leaves it
 *   Ctrl+Shift+T  typewriter mode on/off (writing view)
 *   Ctrl+S        save now
 *   Ctrl+F        find in chapter (writing view)
 *   Ctrl+H        find & replace in chapter (writing view)
 *   Ctrl+Shift+F  search the whole project
 *   F7            Lunaris proofreads the selection, or the chapter (writing view)
 *   Ctrl+Shift+H  search & replace in the whole project
 *   Ctrl+Shift+E  export
 *   Ctrl+N        new project
 *   Ctrl+O        open project
 *
 * While a modal dialog is open, only Ctrl+S works.
 *
 * App-level commands are passed in, so this feature doesn't depend on the shell.
 */
/** App-level actions the shortcuts trigger, supplied by the shell. */
export interface HotkeyCommands {
  newProject: () => void
  openProject: () => void
  save: () => void
  exportManuscript: () => void
}

/** Install the app-wide keyboard shortcuts listed above. Mount once, in App. */
export function useGlobalHotkeys(commands: HotkeyCommands) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ws = useWorkspaceStore.getState()
      const ps = useProjectStore.getState()
      const mod = e.ctrlKey || e.metaKey

      // A modal dialog (Export, Writing stats, Snapshots…) owns the keyboard:
      // only Save still works behind it. Quick-jump isn't modal, so Ctrl+K can toggle it.
      if (document.querySelector('[role="dialog"][aria-modal="true"]') && !(mod && e.key.toLowerCase() === 's')) return

      const writing = useWritingModeStore.getState()
      if (mod && e.shiftKey && e.key === 'Enter' && ws.view === 'write') {
        e.preventDefault()
        writing.toggleFocus()
      } else if (e.key === 'Escape' && writing.focus && !e.defaultPrevented) {
        // Escape that nothing else used (find bar, menus and dialogs handle their own).
        writing.setFocus(false)
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 't' && ws.view === 'write') {
        e.preventDefault()
        writing.toggleTypewriter()
      } else if (e.key === 'F7' && !mod && ws.view === 'write') {
        e.preventDefault()
        void useProofreadStore.getState().run(ws.selection ? 'selection' : 'chapter')
      } else if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        ws.setQuickJumpOpen(!ws.quickJumpOpen)
      } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const order = ps.project.chapterOrder
        const { prev, next } = adjacentChapterIds(order, ws.activeChapterId)
        const target = e.key === 'ArrowUp' ? prev : (next ?? (ws.activeChapterId ? undefined : order[0]))
        if (target) {
          e.preventDefault()
          ws.openChapter(target)
        }
      } else if (mod && e.shiftKey && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
        e.preventDefault()
        useSearchStore.getState().openPanel({ replace: e.key.toLowerCase() === 'h', seed: ws.selection })
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        ws.showTimeline()
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        ws.showOutline()
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        commands.exportManuscript()
      } else if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        if (ws.view === 'write') ws.showCanvas()
        else if (ws.activeChapterId) ws.openChapter(ws.activeChapterId)
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault()
        commands.save()
      } else if (mod && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h') && ws.view === 'write') {
        e.preventDefault()
        useFindBarStore.getState().openBar({ replace: e.key.toLowerCase() === 'h', seed: ws.selection })
      } else if (mod && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        commands.newProject()
      } else if (mod && e.key.toLowerCase() === 'o') {
        e.preventDefault()
        commands.openProject()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [commands])
}
