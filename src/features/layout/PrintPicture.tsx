import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { PAPER } from '@/features/export/preview/drawPage'
import type { PrintBook } from '@/features/export/print/printBook'
import type { PlacedPicture } from '@/features/export/writers/pdfLayout'
import { useProjectStore } from '@/features/project/projectStore'
import { changePicture, draggedShare, markAt } from './layoutEdits'
import { useLayoutStore, type Spot } from './layoutStore'
import { PageButton } from './PageButton'

/** The corners, and which way is out from the picture's middle. */
const CORNERS = [
  { id: 'nw', x: -1, y: -1 },
  { id: 'ne', x: 1, y: -1 },
  { id: 'sw', x: -1, y: 1 },
  { id: 'se', x: 1, y: 1 },
]

interface PrintPictureProps {
  book: PrintBook
  picture: PlacedPicture
  spot: Spot
  /** Screen pixels to the point. */
  scale: number
  selected: boolean
  onSelect: () => void
  onGrab: (e: PointerEvent) => void
  onKeyDown: (e: KeyboardEvent) => void
  onResizing: (on: boolean) => void
}

/** A picture on a printed page: clicked to select it, dragged to move it, and resized by its corners. */
export function PrintPicture({ book, picture: p, spot, scale, selected, onSelect, onGrab, onKeyDown, onResizing }: PrintPictureProps) {
  const [resized, setResized] = useState<{ share: number; of: PrintBook } | null>(null)
  const from = useRef<{ x: number; y: number } | null>(null)
  // Shown at its new size until the pages have been set again with it.
  const share = resized?.of === book ? resized.share : null
  const width = share === null ? p.width : Math.min(p.room.most, (p.room.text * share) / 100)
  const height = (width * p.height) / p.width
  const src = book.images[p.image]

  const stop = () => {
    from.current = null
    onResizing(false)
  }
  const resizing = share !== null
  // Escape puts it back.
  useEffect(() => {
    if (!resizing) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || !from.current) return
      e.preventDefault()
      from.current = null
      onResizing(false)
      setResized(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [resizing, onResizing])

  const finish = () => {
    if (!from.current) return
    stop()
    const { project } = useProjectStore.getState()
    if (share === null || share === p.share || !markAt(project, spot)) return setResized(null)
    const edit = changePicture(project, spot, { size: 'text', share })
    useLayoutStore.getState().edit('resize a picture', edit.after, edit.selected)
  }

  return (
    <>
      {resizing && <span className="layout-resized-from" style={{ left: p.x * scale, top: p.y * scale, width: p.width * scale, height: p.height * scale, background: PAPER }} />}
      <PageButton
        className={`layout-picture${selected ? ' is-selected' : ''}${resizing ? ' is-resizing' : ''}`}
        style={{ left: (p.x + (p.width - width) / 2) * scale, top: p.y * scale, width: width * scale, height: height * scale }}
        aria-label={`Picture: ${p.alt || p.name || 'no name'}`}
        aria-pressed={selected}
        onPointerDown={(e) => e.button === 0 && onGrab(e)}
        onClick={onSelect}
        onKeyDown={onKeyDown}
      >
        {!src && <span>{p.name || 'This picture'} is missing</span>}
        {resizing && src && <img src={src} alt="" draggable={false} style={book.gray ? { filter: 'grayscale(1)' } : undefined} />}
        {resizing && <span className="layout-share">{share}%</span>}
        {/* The keyboard has the width in the panel. */}
        {!p.full &&
          CORNERS.map((c) => (
            <i
              key={c.id}
              aria-hidden
              className={`layout-corner layout-corner--${c.id}`}
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.stopPropagation()
                e.currentTarget.setPointerCapture(e.pointerId)
                from.current = { x: e.clientX, y: e.clientY }
                onSelect()
                onResizing(true)
              }}
              onPointerMove={(e) => {
                const start = from.current
                if (start) setResized({ share: draggedShare(p, ((e.clientX - start.x) * c.x) / scale, ((e.clientY - start.y) * c.y) / scale), of: book })
              }}
              onPointerUp={finish}
              onPointerCancel={() => {
                stop()
                setResized(null)
              }}
            />
          ))}
      </PageButton>
    </>
  )
}
