import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { useWorkspaceStore } from '@/features/project/workspaceStore'
import { Select } from '@/ui'
import { ChapterPlan } from './ChapterPlan'
import { ChapterReader } from './ChapterReader'
import { useSplitStore } from './splitStore'
import './split.css'

const NOTES = 'notes'

/**
 * The pane beside the page in split view: another chapter to read, or the
 * open chapter's notes. Its header picks which; the divider beside it
 * resizes it (drag, or the arrow keys). Where the writing view is narrow it
 * sits under the page instead (split.css).
 */
export function SplitPane({ chapterId }: { chapterId: Id }) {
  const side = useSplitStore((s) => s.side)
  const width = useSplitStore((s) => s.width)
  const order = useProjectStore((s) => s.project.chapterOrder)
  const chapters = useProjectStore((s) => s.project.chapters)
  const pane = useRef<HTMLElement>(null)
  if (!side) return null

  const value = side.kind === 'notes' ? NOTES : side.chapterId
  const options = [
    { value: NOTES, label: 'This chapter’s notes' },
    ...order.flatMap((id, i) => (id === chapterId || !chapters[id] ? [] : [{ value: id, label: `${i + 1}. ${chapters[id].title || 'Untitled'}` }])),
  ]
  const choose = (v: string) => (v === NOTES ? useSplitStore.getState().openNotes() : useSplitStore.getState().openChapter(v))

  // Dragging the divider: the pane's share is what's right of the pointer.
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const row = pane.current?.parentElement
    if (!row) return
    e.preventDefault()
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)
    const move = (ev: globalThis.PointerEvent) => {
      const r = row.getBoundingClientRect()
      useSplitStore.getState().setWidth((r.right - ev.clientX) / r.width)
    }
    const up = () => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', up)
      handle.removeEventListener('pointercancel', up)
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', up)
    handle.addEventListener('pointercancel', up)
  }
  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowLeft' ? 0.02 : e.key === 'ArrowRight' ? -0.02 : 0
    if (!step) return
    e.preventDefault()
    useSplitStore.getState().setWidth(width + step)
  }

  return (
    <>
      <div
        className="split-divider"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the pane beside the page"
        aria-valuenow={Math.round(width * 100)}
        tabIndex={0}
        onPointerDown={drag}
        onKeyDown={nudge}
      />
      <aside ref={pane} className="split-pane" style={{ '--split-width': `${width * 100}%` } as CSSProperties} aria-label="Beside the page" data-area="split">
        <header className="split-head">
          <Select value={value} options={options} onChange={choose} ariaLabel="What to show beside the page" />
          {side.kind === 'chapter' && (
            <button onClick={() => useWorkspaceStore.getState().openChapter(side.chapterId)} data-tip="Write in this chapter; the one you're in goes here">
              Write this one
            </button>
          )}
          <button className="icon-btn" onClick={() => useSplitStore.getState().close()} aria-label="Close the split" data-tip="Close the split">
            ×
          </button>
        </header>
        <div className="split-body">{side.kind === 'notes' ? <ChapterPlan chapterId={chapterId} /> : <ChapterReader key={side.chapterId} chapterId={side.chapterId} />}</div>
      </aside>
    </>
  )
}
