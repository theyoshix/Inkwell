/**
 * "Add to codex" in the manuscript's right-click menu: select a name in the
 * prose and make it an entry, as a character, a place and so on. The manual
 * twin of the companion's name spotting. The new entry's card is pinned, so
 * its details can be filled in straight away.
 */
import { kindsOf, kindWithArticle } from '@/domain/kinds'
import { newId, type CodexKind } from '@/domain/types'
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { useProjectStore } from '@/features/project/projectStore'
import { contributeToMenu, type MenuEntry } from '@/ui'
import { useFloatingCards } from './pinnedCards'
import { nameFromSelection } from './selectionName'


/** Make the entry and pin its card. */
function addEntry(name: string, kind: CodexKind) {
  const id = newId('cx')
  useProjectStore.getState().upsertCodexEntry({ id, kind, name, aliases: [], summary: '', fields: {} })
  useFloatingCards.getState().pin(id)
}

contributeToMenu<EditorMenuContext>(
  EDITOR_MENU_SLOT,
  ({ selection }): MenuEntry[] => {
    const name = nameFromSelection(selection, useProjectStore.getState().project.codex)
    if (!name) return []
    return [
      { kind: 'heading', label: `Add “${name}” to the codex` },
      // Every kind the book has, its own ones too ("As a character", "As a spell").
      ...kindsOf(useProjectStore.getState().project).map((k): MenuEntry => ({
        label: `As ${k.id === 'location' ? 'a place' : kindWithArticle(k)}`,
        icon: <span className={`kind-swatch kind-swatch--${k.id}`} />,
        onSelect: () => addEntry(name, k.id),
      })),
    ]
  },
  'top',
  'add-to-codex',
)
