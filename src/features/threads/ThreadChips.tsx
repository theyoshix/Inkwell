import type { CSSProperties } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { openContextMenu, openMenuBelow, type MenuEntry } from '@/ui'
import { changeThreads as change, newThread, threadColor, threadMenu } from './threadActions'
import { threadList, threadsOf, toggleThread } from './threads'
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

  const pick = (el: Element) => {
    const all = threadList({ threads })
    openMenuBelow(el, [
      ...all.map(
        (t): MenuEntry => ({
          label: t.name,
          icon: <span className="thread-swatch" style={{ background: threadColor(t) }} />,
          checked: on.some((o) => o.id === t.id),
          onSelect: () => change((p) => toggleThread(p, chapterId, t.id, sceneKey), 'tag a plot thread'),
        }),
      ),
      ...(all.length ? [{ kind: 'separator' } as MenuEntry] : []),
      { label: 'New thread…', onSelect: () => void newThread(onto) },
    ])
  }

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
      <button className="thread-add" onClick={(e) => pick(e.currentTarget)} aria-haspopup="menu" data-tip={sceneKey === undefined ? 'Tag the chapter with a plot thread' : 'Tag the scene with a plot thread'}>
        + Thread
      </button>
    </span>
  )
}
