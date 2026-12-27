import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon, openMenuBelow } from '@/ui'
import { entryMenu } from './entryCommands'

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
