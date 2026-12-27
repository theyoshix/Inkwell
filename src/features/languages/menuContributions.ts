/** The story's languages in the manuscript's right-click menu, once there is one. Imported once by the app shell. */
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { useProjectStore } from '@/features/project/projectStore'
import { misspellingAt } from '@/features/spellcheck/spellcheckExtension'
import { isExtraWord } from '@/features/spellcheck/spellStore'
import { replaceSpot, spotAt } from '@/features/thesaurus/spot'
import { contributeToMenu } from '@/ui'
import { lookUpWord } from './languages'
import { useLanguagesStore } from './languagesStore'

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ editor, pos }) => {
    const { languages } = useProjectStore.getState().project
    if (pos === null || !languages?.length) return []
    const spot = spotAt(editor.state, pos)
    if (!spot) return []
    const { show, languageId } = useLanguagesStore.getState()
    const language = languages.find((l) => l.id === languageId) ?? languages[0]
    const known = lookUpWord(languages, spot.word)[0]
    if (known) return [{ label: `“${spot.word}” in ${known.language.name}…`, onSelect: () => show(known.language.id, { word: known.word.word }) }]
    if (misspellingAt(editor.state, pos)) return [{ label: `Add “${spot.word}” to ${language.name}…`, onSelect: () => show(language.id, { word: spot.word }) }]
    // A name (from the codex, say) is nothing to put into another language.
    if (!editor.isEditable || (/^\p{Lu}/u.test(spot.word) && isExtraWord(spot.word))) return []
    const replace = (word: string) => {
      const tr = editor.isDestroyed || !editor.isEditable ? null : replaceSpot(editor.state, spot, word)
      if (tr) editor.view.dispatch(tr)
      return !!tr
    }
    return [{ label: `“${spot.word}” in ${language.name}…`, onSelect: () => show(language.id, { meaning: spot.word.toLowerCase(), replace }) }]
  },
  'top',
  'languages',
)
