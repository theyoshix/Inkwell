import type { Editor } from '@tiptap/core'
import type { Id } from '@/domain/types'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { editorBridge } from './editorBridge'

/**
 * The editor for a chapter, opening it in the writing view if needed.
 * Resolves to null if it doesn't open within a few seconds.
 */
export function editorFor(chapterId: Id): Promise<Editor | null> {
  const ws = useWorkspaceStore.getState()
  const open = editorBridge.get()
  if (open && ws.view === 'write' && ws.activeChapterId === chapterId) return Promise.resolve(open)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      unsubscribe()
      resolve(null)
    }, 3000)
    const unsubscribe = editorBridge.subscribe((editor) => {
      if (!editor || useWorkspaceStore.getState().activeChapterId !== chapterId) return
      clearTimeout(timer)
      unsubscribe()
      resolve(editor)
    })
    ws.openChapter(chapterId)
  })
}
