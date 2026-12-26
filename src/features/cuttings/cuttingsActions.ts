/**
 * Cutting a passage from the open chapter, putting one back, and clearing the
 * drawer. The page's own undo covers the page; the drawer keeps its copy
 * through all of it (cuttings.ts).
 */
import { addCutting, cuttingsOf, cuttingText, markPutBack, removeCuttings } from './cuttings'
import { newId, type Cutting, type Id } from '@/domain/types'
import { editorBridge } from '@/features/editor/editorBridge'
import { useWritingModeStore } from '@/features/editor/writingModeStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { askDelete } from '@/ui'
import { useCuttingsStore } from './cuttingsStore'
import { insertPassage, passageOf, removePassage } from './passage'

/**
 * Move the selected passage from the page to the cuttings. The first one
 * opens the drawer, to show where it went.
 * @returns false when there's no page or nothing selected.
 */
export function cutPassage(): boolean {
  const editor = editorBridge.get()
  const { project, setCuttings } = useProjectStore.getState()
  const chapter = project.chapters[useWorkspaceStore.getState().activeChapterId ?? '']
  const passage = editor?.isEditable ? passageOf(editor.state) : null
  if (!editor || !chapter || !passage) return false
  const first = !cuttingsOf(project).length
  // Kept before it's cut, so there's no moment when it's nowhere.
  setCuttings((p) =>
    addCutting(p, {
      id: newId('ct'),
      content: passage.content,
      ...(passage.inline && { inline: true }),
      text: cuttingText(passage.content),
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      cut: new Date().toISOString(),
    }),
  )
  editor.view.dispatch(removePassage(editor.state))
  editor.view.focus()
  if (first && !useWritingModeStore.getState().focus) useCuttingsStore.getState().openPanel()
  return true
}

/**
 * Put a cutting into the open chapter at the cursor, selected so it's easy
 * to see. It stays in the drawer, listed as back, until it's cleared.
 * @returns false when no chapter is open to put it in.
 */
export function putBack(cutting: Cutting): boolean {
  const editor = editorBridge.get()
  const chapterId = useWorkspaceStore.getState().activeChapterId
  if (!editor?.isEditable || !chapterId) return false
  editor.view.dispatch(insertPassage(editor.state, { content: cutting.content, inline: !!cutting.inline }))
  editor.view.focus()
  useProjectStore.getState().setCuttings((p) => markPutBack(p, cutting.id, chapterId))
  return true
}

const remove = (ids: Id[], label: string) => useProjectStore.getState().change((p) => removeCuttings(p, ids), { label })

/** Throw a cutting away, asking first: it may be the only copy. */
export async function deleteCutting(cutting: Cutting): Promise<void> {
  if (await askDelete({ title: 'Delete this cutting?', message: 'The drawer may have the only copy.', confirmLabel: 'Delete', danger: true })) remove([cutting.id], 'delete a cutting')
}

/** Clear cuttings that are back in the book. */
export function clearCuttings(ids: Id[]): void {
  if (ids.length) remove(ids, 'clear cuttings')
}
