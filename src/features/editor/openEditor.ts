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

/**
 * Open a chapter in the writing view with a passage selected (or the caret
 * at `from`), scrolled to the middle of the page: "jump to fix" from reading mode.
 * @returns false if the chapter didn't open.
 */
export async function openChapterAt(chapterId: Id, from: number, to = from): Promise<boolean> {
  const editor = await editorFor(chapterId)
  if (!editor) return false
  const end = editor.state.doc.content.size
  const clamp = (n: number) => Math.max(1, Math.min(n, end))
  editor.chain().focus().setTextSelection({ from: clamp(from), to: clamp(to) }).run()
  // Middle of the page rather than its edge, once the page has laid out.
  requestAnimationFrame(() => {
    if (editor.isDestroyed) return
    const { node } = editor.view.domAtPos(clamp(from))
    const el = node instanceof Element ? node : node.parentElement
    el?.scrollIntoView({ block: 'center' })
  })
  return true
}
