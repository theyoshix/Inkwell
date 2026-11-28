import { useEffect } from 'react'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { adjacentChapterIds } from './useAdjacentChapters'

/**
 * App-wide shortcuts:
 *   Ctrl+K        quick-jump palette
 *   Alt+↑ / Alt+↓ previous / next chapter
 *   Ctrl+E        toggle canvas / writing view
 *   Ctrl+S        save now
 *   Ctrl+N        new project
 *   Ctrl+O        open project
 *
 * App-level commands are passed in, so this feature doesn't depend on the shell.
 */
/** App-level actions the shortcuts trigger, supplied by the shell. */
export interface HotkeyCommands {
  newProject: () => void
  openProject: () => void
  save: () => void
}

/** Install the app-wide keyboard shortcuts listed above. Mount once, in App. */
export function useGlobalHotkeys(commands: HotkeyCommands) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ws = useWorkspaceStore.getState()
      const ps = useProjectStore.getState()
      const mod = e.ctrlKey || e.metaKey

      if (mod && e.key.toLowerCase() === 'k') {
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
      } else if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        if (ws.view === 'write') ws.showCanvas()
        else if (ws.activeChapterId) ws.openChapter(ws.activeChapterId)
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault()
        commands.save()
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
