import { useActiveCompanion } from '@/features/lunaris/companionStore'
import { CompanionPortrait } from '@/features/lunaris/LunarisAvatar'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { useKeys } from '@/ui'
import { useAiStore } from './aiStore'

/**
 * The companion while their window is hidden: their face peeking in from
 * behind the window's right edge (for Lunaris, an ear and an eye showing).
 * Click to bring them back. They react while answering.
 */
export function LunarisPeek() {
  const busy = useAiStore((s) => s.busy)
  const companion = useActiveCompanion()
  const keys = useKeys('lunaris.togglePanel')
  return (
    <button
      className={`lunaris-peek lunaris-peek--${companion.look} ${busy ? 'lunaris-peek--busy' : ''}`}
      data-area="companion"
      onClick={() => useWorkspaceStore.getState().toggleAiPanel()}
      aria-label={busy ? `${companion.name} is answering. Show their window` : `Show ${companion.name}`}
      data-tip={busy ? `${companion.name} is answering` : `${companion.name} is resting here. Click to bring them back`}
      data-tip-keys={keys}
    >
      <CompanionPortrait companion={companion} mood={busy ? 'talking' : 'idle'} size={40} live={busy} />
    </button>
  )
}
