import type { Editor } from '@tiptap/react'
import { useEffect, useReducer, useSyncExternalStore } from 'react'
import { editorBridge } from './editorBridge'

/**
 * The mounted chapter editor, re-rendering the caller on each of its
 * transactions (for panels that show marks living in the editor), or null
 * when no chapter is open.
 */
export function useLiveEditor(): Editor | null {
  // An external-store read, so an editor registered before this subscribes is still seen.
  const editor = useSyncExternalStore(editorBridge.subscribe, editorBridge.get)
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    if (!editor) return
    editor.on('transaction', rerender)
    return () => void editor.off('transaction', rerender)
  }, [editor])
  return editor && !editor.isDestroyed ? editor : null
}
