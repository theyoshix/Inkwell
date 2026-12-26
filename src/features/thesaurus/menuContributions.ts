/** "Other words for…" in the manuscript's right-click menu. Imported once by the app shell. */
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { contributeToMenu, keysFor } from '@/ui'
import { spotAt } from './spot'
import { bookIsEnglish, showThesaurusFor } from './thesaurusActions'

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ editor, pos }) => {
    if (pos === null || !editor.isEditable || !bookIsEnglish()) return []
    const spot = spotAt(editor.state, pos)
    return spot ? [{ label: `Other words for “${spot.word}”…`, keys: keysFor('write.thesaurus'), onSelect: () => showThesaurusFor(editor, spot) }] : []
  },
  'top',
  'thesaurus',
)
