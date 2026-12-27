import type { Id } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { ageAt } from '@/features/calendar/calendar'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import './namePreview.css'

/** The preview itself: face, name, kind and summary, by the word. */
export function NamePreview({ entryId, anchor }: { entryId: Id; anchor: DOMRect }) {
  const entry = useProjectStore((s) => s.project.codex[entryId])
  const activeChapterId = useWorkspaceStore((s) => s.activeChapterId)
  const image = useProjectStore((s) => (entry?.image ? s.project.images?.[entry.image] : undefined))
  const age = useProjectStore((s) => (entry ? ageAt(s.project, entry, activeChapterId) : null))
  if (!entry) return null
  const width = 280
  // Under the word, kept on screen; above it when there's no room below.
  const left = Math.min(Math.max(8, anchor.left), window.innerWidth - width - 8)
  const below = anchor.bottom + 8
  const style = below + 160 < window.innerHeight ? { left, top: below } : { left, bottom: window.innerHeight - anchor.top + 8 }
  const summary = entry.summary.length > 220 ? `${entry.summary.slice(0, 218).trimEnd()}…` : entry.summary
  return (
    <div className="name-preview" style={{ ...style, width }} role="tooltip">
      <div className="name-preview-head">
        <CardFace kind={entry.kind} name={entry.name} image={image} size={34} />
        <div>
          <div className="name-preview-name">{entry.name}</div>
          <div className="name-preview-kind">
            <span className="name-preview-kindname">{entry.kind}</span>
            {age && ` · ${age}`}
            {entry.aliases.length > 0 && ` · also ${entry.aliases.join(', ')}`}
          </div>
        </div>
      </div>
      {summary && <p className="name-preview-summary">{summary}</p>}
      <div className="name-preview-hint">Ctrl+click to pin their card</div>
    </div>
  )
}
