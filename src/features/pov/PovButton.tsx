import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon, openMenuBelow } from '@/ui'
import { povOf } from './pov'
import { povMenu } from './povActions'
import './pov.css'

/**
 * Whose eyes a chapter, or one scene of it, is seen through: an eye and a
 * name. Click to choose someone else. With nobody chosen it's a faint
 * "+ Point of view" (just "+" and the eye on a compact scene row), shown on
 * hover where it's `compact`.
 */
export function PovButton({ chapterId, sceneKey, compact }: { chapterId: Id; sceneKey?: string; compact?: boolean }) {
  const name = useProjectStore((s) => {
    const chapter = s.project.chapters[chapterId]
    const entry = chapter && povOf(chapter, s.project.codex, sceneKey)
    return entry ? entry.name.trim() || 'Unnamed' : null
  })
  const of = sceneKey === undefined ? 'chapter' : 'scene'
  return (
    <button
      type="button"
      className={['pov-button', name === null && 'pov-button--unset', compact && 'pov-button--compact'].filter(Boolean).join(' ')}
      onClick={(e) => openMenuBelow(e.currentTarget, povMenu(chapterId, sceneKey))}
      aria-haspopup="menu"
      aria-label={name === null ? `Choose whose point of view the ${of} is in` : `Point of view of the ${of}: ${name}`}
      data-tip={name === null ? `Whose eyes this ${of} is seen through` : 'Point of view'}
    >
      {name === null ? (
        // A scene's row is short on room: the eye says it.
        <>+ {compact && of === 'scene' ? <Icon name="eye" size={13} /> : 'Point of view'}</>
      ) : (
        <>
          <Icon name="eye" size={13} />
          <span className="pov-name">{name}</span>
        </>
      )}
    </button>
  )
}
