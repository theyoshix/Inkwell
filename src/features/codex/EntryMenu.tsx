import type { CodexEntry, Id } from '@/domain/types'
import { cardImageMenu } from '@/features/canvas/cardImages'
import { findAppearances } from '@/features/canvas/storyMap'
import { useDialogueStore } from '@/features/dialogue/dialogueStore'
import { useProjectStore } from '@/features/project/projectStore'
import { useRenameStore } from '@/features/rename/renameStore'
import { Icon, openMenuBelow, type MenuEntry } from '@/ui'
import { artMenu } from './artActions'
import { deleteEntry } from './entryActions'

/** What's in an entry's ⋯ menu: the things done to it now and then, kept off the panel itself. */
function entryMenu(entry: CodexEntry): MenuEntry[] {
  const inTheStory = !!findAppearances(useProjectStore.getState().project).byEntry[entry.id]?.length
  return [
    // Typing in the name field changes only the entry; this follows the name into the prose and the codex.
    { label: 'Rename everywhere…', disabled: !entry.name.trim(), onSelect: () => useRenameStore.getState().show(entry.id) },
    ...cardImageMenu(entry.id, 'face picture'),
    ...artMenu(entry.id),
    ...(entry.kind === 'character' ? [{ label: 'Their dialogue…', disabled: !inTheStory, onSelect: () => useDialogueStore.getState().show(entry.id) }] : []),
    { kind: 'separator' },
    { label: 'Delete…', danger: true, onSelect: () => void deleteEntry(entry.id) },
  ]
}

/** The ⋯ button at the top of an entry's panel or floating card. */
export function EntryMenuButton({ entryId }: { entryId: Id }) {
  return (
    <button
      className="icon-btn"
      aria-label="More for this entry"
      aria-haspopup="menu"
      data-tip="More: rename everywhere, pictures, delete"
      onClick={(e) => {
        const entry = useProjectStore.getState().project.codex[entryId]
        if (entry) openMenuBelow(e.currentTarget, entryMenu(entry))
      }}
    >
      <Icon name="more" size={15} />
    </button>
  )
}
