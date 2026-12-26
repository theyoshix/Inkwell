import { useState, type DragEvent } from 'react'
import type { Id } from '@/domain/types'
import { useProjectStore } from '@/features/project/projectStore'
import { placeBeside, placeInPart } from './parts'

/** Where a dragged chapter would land: beside another chapter, or at the start of a part. */
export type DropSpot = { id: Id; side: 'before' | 'after' | 'part' }

/**
 * Dragging chapters by their rows, in the binder and the outline. Over a row's
 * upper half a chapter lands before it, over the lower half after it; over a
 * part's heading, at the start of that part. It joins the part it lands in.
 */
export function useChapterDrag() {
  const [dragId, setDragId] = useState<Id | null>(null)
  const [spot, setSpot] = useState<DropSpot | null>(null)
  const end = () => {
    setDragId(null)
    setSpot(null)
  }
  const drop = () => {
    if (dragId && spot) {
      const { id, side } = spot
      useProjectStore.getState().change((p) => (side === 'part' ? placeInPart(p, dragId, id) : placeBeside(p, dragId, id, side)), { label: 'move chapter' })
    }
    end()
  }
  const over = (e: DragEvent, next: DropSpot) => {
    if (!dragId) return
    e.preventDefault()
    if (spot?.id !== next.id || spot.side !== next.side) setSpot(next)
  }
  return {
    dragId,
    start: setDragId,
    end,
    /** For a chapter's row. */
    chapterRow: (id: Id) => ({
      onDragOver: (e: DragEvent<HTMLElement>) => {
        const box = e.currentTarget.getBoundingClientRect()
        over(e, { id, side: e.clientY < box.top + box.height / 2 ? 'before' : 'after' })
      },
      onDrop: drop,
    }),
    /** For a part's heading. */
    partRow: (id: Id) => ({ onDragOver: (e: DragEvent<HTMLElement>) => over(e, { id, side: 'part' }), onDrop: drop }),
    /** Where the drop line goes on a row, if it's the one under the pointer. */
    sideOn: (id: Id) => (spot?.id === id && dragId !== id ? spot.side : null),
  }
}
