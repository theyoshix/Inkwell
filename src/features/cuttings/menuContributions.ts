/** "Move to cuttings" in the manuscript's right-click menu, for a selection. Imported once by the app shell. */
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { contributeToMenu, keysFor } from '@/ui'
import { cutPassage } from './cuttingsActions'

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ selection, editor }) => (selection.trim() && editor.isEditable ? [{ label: 'Move to cuttings', keys: keysFor('write.cutPassage'), onSelect: () => void cutPassage() }] : []),
  'bottom',
  'cuttings',
)
