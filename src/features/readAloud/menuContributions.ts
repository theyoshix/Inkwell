/**
 * Reading aloud in the manuscript's right-click menu: the selection, or from
 * the sentence clicked. Imported once by the app shell.
 */
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { contributeToMenu } from '@/ui'
import { useReadAloudStore } from './readAloudStore'
import { sentenceStart } from './sentences'

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ editor, selection, pos }) => {
    const { start, play } = useReadAloudStore.getState()
    if (selection) return [{ label: 'Read the selection aloud', onSelect: () => void start() }]
    return [{ label: 'Read aloud from here', disabled: pos === null, onSelect: () => pos !== null && void play(sentenceStart(editor.state.doc, Math.min(pos, editor.state.doc.content.size))) }]
  },
  'bottom',
  'read-aloud',
)
