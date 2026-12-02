import type { Id } from '@/domain/types'
import { editorFor } from '@/features/editor/openEditor'
import { SCENE_BREAK } from '@/features/editor/sceneBreak'
import { OPENING_SCENE } from './scenes'

/**
 * Open a chapter at one of its scenes: the cursor goes to the start of the
 * scene (just after its break, or the chapter's start for the opening scene),
 * scrolled into view.
 */
export async function openScene(chapterId: Id, key: string): Promise<boolean> {
  const editor = await editorFor(chapterId)
  if (!editor) return false
  // The scene-id plugin may still be giving older breaks their ids: let it finish.
  await new Promise((r) => setTimeout(r, 0))
  let at = key === OPENING_SCENE ? 1 : -1
  if (at < 0) {
    editor.state.doc.forEach((node, pos) => {
      if (at < 0 && node.type.name === SCENE_BREAK && node.attrs.id === key) at = pos + node.nodeSize + 1
    })
  }
  if (at < 0) return false
  const end = editor.state.doc.content.size
  editor.chain().focus().setTextSelection(Math.min(at, end)).scrollIntoView().run()
  return true
}
