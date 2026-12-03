/**
 * Notes in the manuscript's right-click menu: Edit and Delete when the
 * pointer is on a note. Imported once by the app shell.
 */
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { contributeToMenu } from '@/ui'
import { removeNote } from './noteNode'
import { useNoteEditorStore } from './noteEditorStore'
import { NOTE, notesOf } from './notes'

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ editor, pos }) => {
    if (pos === null || !editor.isEditable) return []
    // The pointer lands just before or just after a marker.
    const node = [editor.state.doc.nodeAt(pos), pos > 0 ? editor.state.doc.nodeAt(pos - 1) : null].find((n) => n?.type.name === NOTE)
    if (!node) return []
    const id = node.attrs.id as string
    const n = notesOf(editor.getJSON()).find((x) => x.id === id)?.n
    return [
      { kind: 'heading', label: n ? `Note ${n}` : 'Note' },
      { label: 'Edit note…', onSelect: () => useNoteEditorStore.getState().open(id) },
      { label: 'Delete note', onSelect: () => removeNote(editor, id) },
    ]
  },
  'top',
  'notes',
)
