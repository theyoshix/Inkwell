import { ReactNodeViewRenderer } from '@tiptap/react'
import { SceneBreak } from '@/features/editor/sceneBreak'
import { SceneBreakView } from './SceneBreakView'

/** The scene break as the chapter editor draws it: ⁂ with the next scene's summary field (`SceneBreakView`). */
export const EditableSceneBreak = SceneBreak.extend({
  addNodeView() {
    return ReactNodeViewRenderer(SceneBreakView)
  },
})
