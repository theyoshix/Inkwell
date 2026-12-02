/**
 * "Add to codex" in the manuscript's right-click menu: select a name in the
 * prose and make it an entry, as a character, a place and so on. The manual
 * twin of the companion's name spotting. The new entry's card is pinned, so
 * its details can be filled in straight away.
 */
import { newId, type CodexKind } from '@/domain/types'
import { EDITOR_MENU_SLOT, type EditorMenuContext } from '@/features/editor/editorMenu'
import { useProjectStore } from '@/features/project/projectStore'
import { contributeToMenu, type MenuEntry } from '@/ui'
import { useFloatingCards } from './pinnedCards'
import { nameFromSelection } from './selectionName'

const KINDS: { kind: CodexKind; label: string }[] = [
  { kind: 'character', label: 'As a character' },
  { kind: 'location', label: 'As a place' },
  { kind: 'item', label: 'As an item' },
  { kind: 'faction', label: 'As a faction' },
  { kind: 'lore', label: 'As lore' },
]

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
      ...KINDS.map((k): MenuEntry => ({ label: k.label, icon: <span className={`kind-swatch kind-swatch--${k.kind}`} />, onSelect: () => addEntry(name, k.kind) })),
    ]
  },
  'top',
  'add-to-codex',
)
