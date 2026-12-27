import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { stepsOf } from '@/domain/linkSteps'
import { useStoryTime, useStoryTimeStore } from '@/features/codex/storyTimeStore'
import { chapterShort, slotAt } from '@/features/codex/strip'
import { useProjectStore } from '@/features/project/projectStore'
import { Icon } from '@/ui'

/**
 * The chapter the canvas shows links as of, as a small slider above its
 * toolbar: the start of the book, then each chapter, with a tick where a link
 * changes. Only there once a link changes in this book.
 */
export function LinkTimeBar() {
  const project = useProjectStore((s) => s.project)
  const picked = useStoryTimeStore((s) => s.picked)
  const asOf = useStoryTime()
  const track = useRef<HTMLDivElement>(null)
  const { chapterOrder, chapters } = project
  const turns = new Set(project.relationships.flatMap((r) => stepsOf(r, project).map((s) => chapterOrder.indexOf(s.chapterId) + 1)))
  turns.delete(0)
  if (turns.size === 0) return null

  // 0 is the start of the book, chapters count from 1.
  const last = chapterOrder.length
  const at = asOf ? chapterOrder.indexOf(asOf) + 1 : 0
  const words = (slot: number) => (slot ? chapterShort(slot - 1, chapters[chapterOrder[slot - 1]]?.title ?? '') : 'The start')
  const go = (slot: number) => slot !== at && useStoryTimeStore.getState().pick(slot ? chapterOrder[slot - 1] : null)
  const under = (e: PointerEvent<HTMLDivElement>) => {
    const box = track.current?.getBoundingClientRect()
    if (box) go(slotAt(e.clientX - box.left, box.width, last + 1))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const { key } = e
    const later = key === 'ArrowRight' || key === 'ArrowUp'
    const to = later ? at + 1 : key === 'ArrowLeft' || key === 'ArrowDown' ? at - 1 : key === 'Home' ? 0 : key === 'End' ? last : null
    if (to === null) return
    e.preventDefault()
    // The canvas moves with the arrows too.
    e.stopPropagation()
    go(Math.min(last, Math.max(0, to)))
  }
  const place = (slot: number) => `${((slot + 0.5) / (last + 1)) * 100}%`
  return (
    <div className="link-time">
      <span className="link-time-label">Links at</span>
      <div
        ref={track}
        className="link-time-track nopan"
        role="slider"
        tabIndex={0}
        aria-label="Show links as they stand at a chapter"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={at}
        aria-valuetext={words(at)}
        style={{ '--at': place(at) } as CSSProperties}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          try {
            e.currentTarget.setPointerCapture(e.pointerId)
          } catch {
            // Not a live pointer (some pens, tests): it still works while it's over the track.
          }
          under(e)
        }}
        onPointerMove={(e) => e.buttons & 1 && under(e)}
        onKeyDown={onKeyDown}
      >
        {[...turns].map((slot) => (
          <i key={slot} style={{ left: place(slot) }} />
        ))}
      </div>
      <span className="link-time-now">{words(at)}</span>
      {picked !== undefined && (
        <button className="icon-btn" aria-label="Follow the chapter you're in" data-tip="Follow the chapter you’re in" onClick={() => useStoryTimeStore.getState().pick(undefined)}>
          <Icon name="close" size={12} />
        </button>
      )}
    </div>
  )
}
