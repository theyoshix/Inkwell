import type { CSSProperties } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { openContextMenu, openMenuBelow } from '@/ui'
import { threadColor, threadMenu, threadPicker } from './threadActions'
import { threadsOf } from './threads'
import './threads.css'

/**
 * The plot threads on a chapter, or one scene of it: a colored chip each
 * (right-click to rename, recolor, take off or delete) and "+ Thread" to tag
 * it with another, or a new one.
 */
export function ThreadChips({ chapterId, sceneKey, compact }: { chapterId: Id; sceneKey?: string; compact?: boolean }) {
  const threads = useProjectStore((s) => s.project.threads)
  // Select the chapter itself: `threadsOf` makes a new empty list each call, which a selector mustn't return.
  const chapter = useProjectStore((s) => s.project.chapters[chapterId])
  const tagged = chapter ? threadsOf(chapter, sceneKey) : undefined
  const onto = { chapterId, sceneKey }
  const on = (tagged ?? []).flatMap((id) => (threads?.[id] ? [threads[id]] : []))

  return (
    <span className={compact ? 'thread-chips thread-chips--compact' : 'thread-chips'} aria-label={sceneKey === undefined ? 'Plot threads in this chapter' : 'Plot threads in this scene'}>
      {on.map((t) => (
        <span
          key={t.id}
          className="thread-chip"
          style={{ '--thread': threadColor(t) } as CSSProperties}
          onContextMenu={(e) => openContextMenu(e, threadMenu(t, onto))}
          data-tip={(sceneKey === undefined && chapter?.plotNotes?.[t.id]?.trim()) || 'Right-click to rename, recolor or take it off'}
        >
          {t.name}
        </span>
      ))}
      <button className="thread-add" onClick={(e) => openMenuBelow(e.currentTarget, threadPicker(chapterId, sceneKey))} aria-haspopup="menu" data-tip={sceneKey === undefined ? 'Tag the chapter with a plot thread' : 'Tag the scene with a plot thread'}>
        + Thread
      </button>
    </span>
  )
}
