/**
 * Starting a comment on the selected passage: from the shortcut
 * (Ctrl+Alt+M), the Story menu, or the manuscript's right-click menu
 * (registered here). The new comment's card opens in the margin for its note.
 */
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { editorBridge } from '@/features/editor/editorBridge'
import { contributeToMenu, keysFor } from '@/ui'
import { addComment } from './comments'
import { useCommentsStore } from './commentsStore'

/**
 * Comment on the open chapter's selection and open its card for writing.
 * @returns false when there's no editor or no selection.
 */
export function startComment(): boolean {
  const editor = editorBridge.get()
  if (!editor) return false
  const id = addComment(editor)
  if (!id) return false
  useCommentsStore.getState().set({ shown: true, activeId: id, editingId: id })
  return true
}

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ selection }) => (selection.trim() ? [{ label: 'Comment', keys: keysFor('write.comment'), onSelect: () => void startComment() }] : []),
  'bottom',
  'comment',
)
