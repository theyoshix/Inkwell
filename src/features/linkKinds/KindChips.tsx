import { linkKindsOf, PLAIN_LINK } from '@/domain/linkKinds'
import type { LinkKind } from '@/domain/types'
import { LineSwatch } from '@/features/canvas/LineSwatch'
import { useProjectStore } from '@/features/project/projectStore'

/** The kinds of link as small buttons in a row, one pressed: for saying what a link is while typing its words. */
export function KindChips({ kind, onPick }: { kind: LinkKind | undefined; onPick: (kind: LinkKind | undefined) => void }) {
  const linkKinds = useProjectStore((s) => s.project.linkKinds)
  const linkKindColors = useProjectStore((s) => s.project.linkKindColors)
  return (
    <div className="link-add-kinds" role="group" aria-label="Kind of link">
      {linkKindsOf({ linkKinds, linkKindColors }).map((k) => {
        const value = k.id === PLAIN_LINK ? undefined : k.id
        return (
          <button key={k.id} className="link-chip" aria-pressed={kind === value} onClick={() => onPick(value)}>
            <LineSwatch info={k} />
            {k.id === PLAIN_LINK ? 'Plain' : k.label}
          </button>
        )
      })}
    </div>
  )
}
