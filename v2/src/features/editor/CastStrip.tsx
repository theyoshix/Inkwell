import { useDeferredValue, useMemo } from 'react'
import type { Id } from '@/domain/types'
import { CardFace } from '@/features/canvas/cards'
import { findAppearances } from '@/features/canvas/storyMap'
import { useFloatingCards } from '@/features/codex/pinnedCards'
import { useProjectStore } from '@/features/project/projectStore'
import { openMenuBelow } from '@/ui'
import './namePreview.css'

/** Faces shown before the rest fold into "+n". */
const SHOWN = 8

/**
 * Who and what appears in this chapter, as faces along its header, most
 * mentioned first (from who-appears-where, the same data as the canvas).
 * Click a face to pin their card while you write. Shows nothing until the
 * chapter mentions someone from the codex.
 */
export function CastStrip({ chapterId }: { chapterId: Id }) {
  // The prose changes on every keystroke: look again once typing settles.
  const project = useDeferredValue(useProjectStore((s) => s.project))
  const cast = useMemo(() => {
    const ids = findAppearances(project).byChapter[chapterId] ?? []
    return ids.flatMap((id) => (project.codex[id] ? [project.codex[id]] : []))
  }, [project, chapterId])
  if (cast.length === 0) return null

  const pin = (id: Id) => useFloatingCards.getState().pin(id)
  const shown = cast.slice(0, SHOWN)
  const rest = cast.slice(SHOWN)
  return (
    <div className="cast-strip" aria-label="In this chapter">
      <span className="cast-strip-label">In this chapter</span>
      {shown.map((e) => (
        <button key={e.id} className="cast-strip-face" onClick={() => pin(e.id)} data-tip={`${e.name}: pin their card`} aria-label={`Pin ${e.name}'s card`}>
          <CardFace kind={e.kind} name={e.name} image={e.image ? project.images?.[e.image] : undefined} size={24} />
        </button>
      ))}
      {rest.length > 0 && (
        <button
          className="cast-strip-more"
          aria-haspopup="menu"
          onClick={(ev) => openMenuBelow(ev.currentTarget, rest.map((e) => ({ label: e.name, onSelect: () => pin(e.id) })))}
        >
          +{rest.length}
        </button>
      )}
    </div>
  )
}
