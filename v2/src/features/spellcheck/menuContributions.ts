/**
 * Spelling fixes at the top of the manuscript's right-click menu, shown when
 * the pointer is on a squiggled word. Imported once by the app shell.
 */
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { useProjectStore } from '@/features/project/projectStore'
import { contributeToMenu, type MenuEntry } from '@/ui'
import { spellLanguage } from '@/features/style/houseStyle'
import { spellChecker } from './engine/workerChecker'
import { misspellingAt } from './spellcheckExtension'
import { useSpellStore } from './spellStore'
import { matchCase, normalizeWord } from './tokenize'

const MAX_SUGGESTIONS = 6

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  async ({ editor, pos }) => {
    if (pos === null) return []
    const miss = misspellingAt(editor.state, pos)
    if (!miss) return []
    const { word, from, to } = miss

    /** Replace the word, but only if it's still there unchanged. */
    const replace = (text: string) => {
      if (editor.state.doc.textBetween(from, to) !== word) return
      editor.chain().focus().insertContentAt({ from, to }, text).run()
    }

    let suggestions: string[] = []
    try {
      suggestions = await spellChecker.suggest(normalizeWord(word), MAX_SUGGESTIONS, spellLanguage(useProjectStore.getState().project))
    } catch {
      // engine unavailable: still offer the dictionary actions
    }
    // Keep the writer's curly apostrophe if they used one.
    const curly = word.includes('’')
    const fixes: MenuEntry[] = suggestions.length
      ? suggestions.map((s) => {
          const text = matchCase(word, curly ? s.replace(/'/g, '’') : s)
          return { label: text, onSelect: () => replace(text) }
        })
      : [{ label: 'No suggestions', disabled: true, onSelect: () => {} }]

    return [
      { kind: 'heading', label: `Spelling: ${word}` },
      ...fixes,
      { kind: 'separator' },
      { label: 'Ignore', onSelect: () => useSpellStore.getState().ignore(word) },
      { label: 'Add to project dictionary', onSelect: () => useProjectStore.getState().addToProjectDictionary(normalizeWord(word)) },
      { label: 'Add to my dictionary', onSelect: () => useSpellStore.getState().addPersonal(word) },
    ]
  },
  'top',
  'spelling',
)
